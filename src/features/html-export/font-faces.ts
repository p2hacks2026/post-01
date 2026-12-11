// Fontsource の CSS の @font-face 1つ分。url は woff2 の URL か data URL
export type FontFaceSource = {
  family: string;
  weight: number;
  unicodeRange: string;
  url: string;
};

export type EmbeddedFontFace = Omit<FontFaceSource, "url"> & { dataUrl: string };

function firstMatch(text: string, pattern: RegExp): string | undefined {
  return pattern.exec(text)?.[1]?.trim();
}

// 開発サーバーの CSS とビルドした CSS（空白とクォートが省かれる）の両方を読む
export function parseFontFaces(css: string): FontFaceSource[] {
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].flatMap(([, block = ""]) => {
    const family = firstMatch(block, /font-family:([^;]+)/)?.replace(/^["']|["']$/g, "");
    const weight = Number(firstMatch(block, /font-weight:([^;]+)/));
    const unicodeRange = firstMatch(block, /unicode-range:([^;]+)/);
    const url = firstMatch(
      block,
      /url\(\s*["']?([^"')]+)["']?\s*\)\s*format\(\s*["']woff2["']\s*\)/,
    );
    if (!family || !Number.isInteger(weight) || !unicodeRange || !url) return [];
    return [{ family, weight, unicodeRange, url }];
  });
}

function parseRange(part: string): [number, number] | undefined {
  const match = /^U\+([0-9A-F?]+)(?:-([0-9A-F]+))?$/i.exec(part.trim());
  if (!match?.[1]) return undefined;
  const [, start, end] = match;
  if (end) return [Number.parseInt(start, 16), Number.parseInt(end, 16)];
  return [
    Number.parseInt(start.replaceAll("?", "0"), 16),
    Number.parseInt(start.replaceAll("?", "F"), 16),
  ];
}

export function coversAny(unicodeRange: string, codePoints: ReadonlySet<number>): boolean {
  const ranges = unicodeRange
    .split(",")
    .map(parseRange)
    .filter((range) => range !== undefined);
  for (const codePoint of codePoints) {
    if (ranges.some(([start, end]) => start <= codePoint && codePoint <= end)) return true;
  }
  return false;
}

export function codePointsOf(text: string): Set<number> {
  return new Set(Array.from(text, (char) => char.codePointAt(0) ?? 0));
}

// text の文字を1つでも含む @font-face だけを選ぶ
export function selectFontFaces(faces: readonly FontFaceSource[], text: string): FontFaceSource[] {
  const codePoints = codePointsOf(text);
  return faces.filter((face) => coversAny(face.unicodeRange, codePoints));
}

const FONT_FAMILY = /^[\w ]+$/;
const UNICODE_RANGE = /^[\s\w+?,-]+$/;
const WOFF2_DATA_URL = /^data:font\/woff2;base64,[A-Za-z0-9+/]+=*$/;

// <style> の中身にするので、名前と範囲と data URL が想定の形かを確かめてから組み立てる
export function fontFaceCss(faces: readonly EmbeddedFontFace[]): string {
  return faces
    .map((face) => {
      if (
        !FONT_FAMILY.test(face.family) ||
        !UNICODE_RANGE.test(face.unicodeRange) ||
        !WOFF2_DATA_URL.test(face.dataUrl)
      ) {
        throw new Error(`Unexpected font face: ${face.family} ${face.weight}`);
      }
      return `@font-face{font-family:"${face.family}";font-style:normal;font-weight:${face.weight};src:url(${face.dataUrl}) format("woff2");unicode-range:${face.unicodeRange}}`;
    })
    .join("\n");
}
