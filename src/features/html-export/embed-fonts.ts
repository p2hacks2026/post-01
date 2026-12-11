import lineSeed400 from "@fontsource/line-seed-jp/400.css?inline";
import lineSeed700 from "@fontsource/line-seed-jp/700.css?inline";
import oflLicense from "@fontsource/line-seed-jp/LICENSE?raw";
import notoSans700 from "@fontsource/noto-sans-jp/700.css?inline";
import { blobToDataUrl } from "./data-url";
import { type EmbeddedFontFace, fontFaceCss, parseFontFaces, selectFontFaces } from "./font-faces";

// 著作権の表示は、Fontsource の LICENSE ではなく woff2 の中の表示（name テーブル）を写す
const FONT_NOTICE = `LINE Seed JP: © LY Corporation
Noto Sans JP: (c) 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'.
These fonts are licensed under the SIL Open Font License, Version 1.1.`;

// LICENSE の先頭の著作権の行を除き、規約の本文だけを使う
const OFL_TEXT = oflLicense.slice(oflLicense.indexOf("SIL OPEN FONT LICENSE"));

const LICENSE_COMMENT = `/*\n${FONT_NOTICE}\n\n${OFL_TEXT.replaceAll("*/", "* /")}\n*/`;

async function toEmbedded(
  face: ReturnType<typeof parseFontFaces>[number],
): Promise<EmbeddedFontFace> {
  const { url, ...rest } = face;
  if (url.startsWith("data:")) return { ...rest, dataUrl: url };
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET font failed: ${res.status}`);
  const blob = new Blob([await res.arrayBuffer()], { type: "font/woff2" });
  return { ...rest, dataUrl: await blobToDataUrl(blob) };
}

// sans はファイル全体の文字、cloud はワードクラウドに出す文字。それぞれの書体のうち、文字を含む woff2 だけを入れる
export async function embedFonts(texts: { sans: string; cloud: string }): Promise<string> {
  const faces = [
    ...selectFontFaces(parseFontFaces(lineSeed400 + lineSeed700), texts.sans),
    ...selectFontFaces(parseFontFaces(notoSans700), texts.cloud),
  ];
  const embedded = await Promise.all(faces.map(toEmbedded));
  return `${LICENSE_COMMENT}\n${fontFaceCss(embedded)}`;
}
