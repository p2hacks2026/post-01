import { expect, test } from "vitest";
import { placeMarker } from "./marker-placement";

test("右に出した入力欄が画面の右端にちょうど収まるときは、右に出す", () => {
  expect(placeMarker({ x: 662, y: 400 }, 288, 1000).panelLeft).toBe(false);
});

test("右に出した入力欄が画面の右端から1pxはみ出すときは、左に出す", () => {
  expect(placeMarker({ x: 663, y: 400 }, 288, 1000).panelLeft).toBe(true);
});

test("左右どちらもはみ出すときは、はみ出しが少ない側に出す", () => {
  expect(placeMarker({ x: 150, y: 400 }, 288, 375).panelLeft).toBe(false);
  expect(placeMarker({ x: 250, y: 400 }, 288, 375).panelLeft).toBe(true);
});

test("吹き出しが短いときは、入力欄なら左に出す位置でも右に出す", () => {
  expect(placeMarker({ x: 800, y: 400 }, 120, 1000).panelLeft).toBe(false);
});

test("点の上のアイコンが画面の上端にちょうど収まるときは、点の上に出す", () => {
  expect(placeMarker({ x: 100, y: 78 }, 0, 1000).iconBelow).toBe(false);
});

test("点の上のアイコンが画面の上端から1pxはみ出すときは、点の下に出す", () => {
  expect(placeMarker({ x: 100, y: 77 }, 0, 1000).iconBelow).toBe(true);
});
