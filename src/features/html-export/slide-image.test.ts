import { expect, test } from "vitest";
import { fitWithin, MAX_LONG_SIDE_PX } from "./slide-image";

test("横長の画像は、横を上限に縮めて縦横の比を保つ", () => {
  expect(fitWithin({ width: 1920, height: 1080 }, MAX_LONG_SIDE_PX)).toEqual({
    width: 1280,
    height: 720,
  });
});

test("縦長の画像は、縦を上限に縮めて縦横の比を保つ", () => {
  expect(fitWithin({ width: 1080, height: 1920 }, MAX_LONG_SIDE_PX)).toEqual({
    width: 720,
    height: 1280,
  });
});

test("長辺がちょうど上限の画像は、大きさを変えない", () => {
  expect(fitWithin({ width: 1280, height: 960 }, MAX_LONG_SIDE_PX)).toEqual({
    width: 1280,
    height: 960,
  });
});

test("上限より小さい画像は、大きくしない", () => {
  expect(fitWithin({ width: 800, height: 600 }, MAX_LONG_SIDE_PX)).toEqual({
    width: 800,
    height: 600,
  });
});

test("縮めた大きさは整数に丸める", () => {
  // 1920×1081を1280pxにすると、縦は720.666…pxになる
  expect(fitWithin({ width: 1920, height: 1081 }, MAX_LONG_SIDE_PX)).toEqual({
    width: 1280,
    height: 721,
  });
});

test("極端に細長い画像でも、短辺を0pxにしない", () => {
  expect(fitWithin({ width: 10000, height: 1 }, MAX_LONG_SIDE_PX)).toEqual({
    width: 1280,
    height: 1,
  });
});
