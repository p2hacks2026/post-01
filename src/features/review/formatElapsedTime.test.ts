import { expect, test } from "vitest";
import { formatElapsedTime } from "./formatElapsedTime";

const origin = 1_700_000_000_000;

test("起点と同じ時刻は 0:00 になる", () => {
  expect(formatElapsedTime(origin, origin)).toBe("0:00");
});

test("1秒に満たない端数は切り捨てる", () => {
  expect(formatElapsedTime(origin + 999, origin)).toBe("0:00");
});

test("59秒は 0:59、60秒は 1:00 になる", () => {
  expect(formatElapsedTime(origin + 59_000, origin)).toBe("0:59");
  expect(formatElapsedTime(origin + 60_000, origin)).toBe("1:00");
});

test("秒を2桁にそろえる", () => {
  expect(formatElapsedTime(origin + (3 * 60 + 7) * 1000, origin)).toBe("3:07");
});

test("60分を超えても分のまま数える", () => {
  expect(formatElapsedTime(origin + (75 * 60 + 3) * 1000, origin)).toBe("75:03");
});

test("起点より前は「開始前」になる", () => {
  expect(formatElapsedTime(origin - 1, origin)).toBe("開始前");
  expect(formatElapsedTime(origin - 60_000, origin)).toBe("開始前");
});
