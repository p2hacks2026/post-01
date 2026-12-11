import { expect, test } from "vitest";
import {
  coversAny,
  codePointsOf,
  fontFaceCss,
  parseFontFaces,
  selectFontFaces,
} from "./font-faces";

const DEV_CSS = `/* line-seed-jp-[0]-400-normal */
@font-face {
  font-family: 'LINE Seed JP';
  font-style: normal;
  font-display: swap;
  font-weight: 400;
  src: url(/node_modules/@fontsource/line-seed-jp/files/line-seed-jp-0-400-normal.woff2) format('woff2'), url(/node_modules/@fontsource/line-seed-jp/files/line-seed-jp-0-400-normal.woff) format('woff');
  unicode-range: U+3042,U+3044-3046;
}`;

const BUILD_CSS =
  '@font-face{font-family:LINE Seed JP;font-style:normal;font-display:swap;font-weight:700;src:url(data:font/woff2;base64,d09GMgAB)format("woff2"),url(/assets/a.woff)format("woff");unicode-range:U+0000-00FF}';

test("開発サーバーの CSS とビルドした CSS の両方から、woff2 の URL を読む", () => {
  expect(parseFontFaces(DEV_CSS + BUILD_CSS)).toEqual([
    {
      family: "LINE Seed JP",
      weight: 400,
      unicodeRange: "U+3042,U+3044-3046",
      url: "/node_modules/@fontsource/line-seed-jp/files/line-seed-jp-0-400-normal.woff2",
    },
    {
      family: "LINE Seed JP",
      weight: 700,
      unicodeRange: "U+0000-00FF",
      url: "data:font/woff2;base64,d09GMgAB",
    },
  ]);
});

test("文字を1つでも含む範囲の @font-face だけを選ぶ", () => {
  const faces = parseFontFaces(DEV_CSS + BUILD_CSS);
  expect(selectFontFaces(faces, "い").map((face) => face.weight)).toEqual([400]);
  expect(selectFontFaces(faces, "A").map((face) => face.weight)).toEqual([700]);
  expect(selectFontFaces(faces, "漢")).toEqual([]);
});

test("範囲の端の文字と、? を使った範囲も含むとみなす", () => {
  expect(coversAny("U+3044-3046", codePointsOf("う"))).toBe(true);
  expect(coversAny("U+3044-3046", codePointsOf("え"))).toBe(false);
  expect(coversAny("U+30??", codePointsOf("ア"))).toBe(true);
});

test("woff2 でない data URL は、@font-face にせず失敗にする", () => {
  expect(() =>
    fontFaceCss([
      {
        family: "LINE Seed JP",
        weight: 400,
        unicodeRange: "U+0-7F",
        dataUrl: "data:text/html;base64,PA==",
      },
    ]),
  ).toThrow("Unexpected font face");
  expect(
    fontFaceCss([
      {
        family: "LINE Seed JP",
        weight: 400,
        unicodeRange: "U+0-7F",
        dataUrl: "data:font/woff2;base64,d09G",
      },
    ]),
  ).toBe(
    '@font-face{font-family:"LINE Seed JP";font-style:normal;font-weight:400;src:url(data:font/woff2;base64,d09G) format("woff2");unicode-range:U+0-7F}',
  );
});
