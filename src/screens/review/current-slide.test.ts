import { expect, test } from "vitest";
import { currentSlideIndex } from "./current-slide";

test("どのまとまりも線より下なら null を返す", () => {
  expect(currentSlideIndex([300, 700], 40)).toBeNull();
});

test("上端が線より上にある最後のまとまりを返す", () => {
  expect(currentSlideIndex([-900, -400, 200], 40)).toBe(1);
});

test("まとまりの間の隙間が線に来ている間は、前のまとまりのままにする", () => {
  expect(currentSlideIndex([-400, 60], 40)).toBe(0);
});

test("上端が線から1px 下までなら、線に届いたとみなす", () => {
  expect(currentSlideIndex([-400, 41], 40)).toBe(1);
  expect(currentSlideIndex([-400, 41.5], 40)).toBe(0);
});

test("スライドがないときは null を返す", () => {
  expect(currentSlideIndex([], 40)).toBeNull();
});
