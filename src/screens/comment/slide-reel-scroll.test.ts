import { expect, test } from "vitest";
import { slideAtScrollEnd } from "./slide-reel-scroll";

test("小さなホイール操作でも進行方向のスライドに止まり、大きな操作では複数枚進む", () => {
  expect(slideAtScrollEnd(100, 610.5, 1, 5)).toBe(2);
  expect(slideAtScrollEnd(510, 610.5, -1, 5)).toBe(1);
  expect(slideAtScrollEnd(1250, 610.5, 1, 5)).toBe(4);
  expect(slideAtScrollEnd(30, 610.5, -1, 5)).toBe(1);
});

test("中心に到達したときの端数で余計に進まず、最初と最後の範囲を保つ", () => {
  expect(slideAtScrollEnd(611, 610.5, 1, 3)).toBe(2);
  expect(slideAtScrollEnd(610, 610.5, -1, 3)).toBe(2);
  expect(slideAtScrollEnd(-15, 610.5, -1, 3)).toBe(1);
  expect(slideAtScrollEnd(1250, 610.5, 1, 3)).toBe(3);
});
