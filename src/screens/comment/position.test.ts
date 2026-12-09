import { expect, test } from "vitest";
import { isInSlide, toSlideRatio } from "./position";

const slide = { left: 100, top: 50, width: 400, height: 200 };

test("スライドの左上と右下を (0, 0) と (1, 1) にする", () => {
  expect(toSlideRatio({ x: 100, y: 50 }, slide)).toEqual({ x: 0, y: 0 });
  expect(toSlideRatio({ x: 500, y: 250 }, slide)).toEqual({ x: 1, y: 1 });
});

test("スライドの大きさが違っても、同じ場所は同じ割合になる", () => {
  const half = { left: 0, top: 0, width: 200, height: 100 };
  expect(toSlideRatio({ x: 300, y: 150 }, slide)).toEqual(toSlideRatio({ x: 100, y: 50 }, half));
});

test("スライドの外を押しても 0 から 1 の範囲にする", () => {
  expect(toSlideRatio({ x: 0, y: 400 }, slide)).toEqual({ x: 0, y: 1 });
});

test("スライドの境界の上は中に含め、外は含めない", () => {
  const rect = { left: 100, top: 50, right: 500, bottom: 250 };
  expect(isInSlide({ x: 100, y: 250 }, rect)).toBe(true);
  expect(isInSlide({ x: 99, y: 100 }, rect)).toBe(false);
  expect(isInSlide({ x: 300, y: 251 }, rect)).toBe(false);
});
