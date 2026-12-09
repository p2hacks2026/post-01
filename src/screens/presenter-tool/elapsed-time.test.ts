import { expect, test } from "vitest";
import { formatElapsedTime, msUntilNextSecond } from "./elapsed-time";

test("0 ミリ秒は 0:00 になる", () => {
  expect(formatElapsedTime(0)).toBe("0:00");
});

test("1 秒に満たない端数は切り捨てる", () => {
  expect(formatElapsedTime(999)).toBe("0:00");
  expect(formatElapsedTime(1000)).toBe("0:01");
});

test("59 秒の次は 1:00 になる", () => {
  expect(formatElapsedTime(59_999)).toBe("0:59");
  expect(formatElapsedTime(60_000)).toBe("1:00");
});

test("60 分を超えても分で数える", () => {
  expect(formatElapsedTime(3_600_000)).toBe("60:00");
});

test("負の値は 0:00 になる", () => {
  expect(formatElapsedTime(-1)).toBe("0:00");
});

test("次に秒が変わるまでの時間を返す", () => {
  expect(msUntilNextSecond(0)).toBe(1000);
  expect(msUntilNextSecond(1)).toBe(999);
  expect(msUntilNextSecond(1999)).toBe(1);
});

test("経過時間が負のときも、次に秒が変わるまでの時間を返す", () => {
  expect(msUntilNextSecond(-1)).toBe(1);
  expect(msUntilNextSecond(-1000)).toBe(1000);
});
