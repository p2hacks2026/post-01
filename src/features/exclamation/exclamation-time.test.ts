import { expect, test } from "vitest";
import { formatExclamationTime } from "./exclamation-time";

const origin = 1_700_000_000_000;

test("起点より前に送られた「！」は「開始前」を返す", () => {
  expect(formatExclamationTime(origin - 1, origin)).toBe("開始前");
});

test("起点ちょうどに送られた「！」は 00:00 を返す", () => {
  expect(formatExclamationTime(origin, origin)).toBe("00:00");
});

test("1秒に満たない端数は切り捨てる", () => {
  expect(formatExclamationTime(origin + 12_999, origin)).toBe("00:12");
});

test("59分59秒は 59:59 を返す", () => {
  expect(formatExclamationTime(origin + (59 * 60 + 59) * 1000, origin)).toBe("59:59");
});

test("60分を超えても分の桁を増やして返す", () => {
  expect(formatExclamationTime(origin + (75 * 60 + 5) * 1000, origin)).toBe("75:05");
});
