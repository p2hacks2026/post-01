import { expect, test } from "vitest";
import { toSlidePosition } from "./slide-position";

const rect = { left: 100, top: 50, width: 1000, height: 562.5 };

test("スライドの左上は (0, 0)、右下は (1, 1) になる", () => {
  expect(toSlidePosition(100, 50, rect)).toEqual({ x: 0, y: 0 });
  expect(toSlidePosition(1100, 612.5, rect)).toEqual({ x: 1, y: 1 });
});

test("スライドの大きさが変わっても、同じ場所は同じ割合になる", () => {
  const half = { left: 0, top: 0, width: 500, height: 281.25 };
  expect(toSlidePosition(350, 190.625, rect)).toEqual({ x: 0.25, y: 0.25 });
  expect(toSlidePosition(125, 70.3125, half)).toEqual({ x: 0.25, y: 0.25 });
});

test("スライドの外にはみ出した位置は 0 から 1 に収める", () => {
  expect(toSlidePosition(99.5, 49.5, rect)).toEqual({ x: 0, y: 0 });
  expect(toSlidePosition(1100.5, 613, rect)).toEqual({ x: 1, y: 1 });
});
