import { expect, test } from "vitest";
import { formatPresentationTime } from "./presentation-time";

const startedAt = new Date(2026, 11, 13, 12, 45).getTime();
const origin = startedAt + 30_000;

test("日付は開始の日付、長さは起点から終了までの分と秒を出す", () => {
  expect(formatPresentationTime(startedAt, origin, origin + (6 * 60 + 30) * 1000)).toBe(
    "12月13日　発表時間：6分30秒",
  );
});

test("1秒に満たない端数は切り捨てる", () => {
  expect(formatPresentationTime(startedAt, origin, origin + 59_999)).toBe(
    "12月13日　発表時間：0分59秒",
  );
});

test("1分未満も分から書く", () => {
  expect(formatPresentationTime(startedAt, origin, origin + 42_000)).toBe(
    "12月13日　発表時間：0分42秒",
  );
});

test("ちょうど1分は 1分0秒 を出す", () => {
  expect(formatPresentationTime(startedAt, origin, origin + 60_000)).toBe(
    "12月13日　発表時間：1分0秒",
  );
});

test("60分を超えても分の数をそのまま増やし、秒は0で埋めない", () => {
  expect(formatPresentationTime(startedAt, origin, origin + (75 * 60 + 5) * 1000)).toBe(
    "12月13日　発表時間：75分5秒",
  );
});

test("日をまたいだ発表は開始の日付を出す", () => {
  const lateStart = new Date(2026, 11, 13, 23, 55).getTime();
  expect(formatPresentationTime(lateStart, lateStart, lateStart + 10 * 60 * 1000)).toBe(
    "12月13日　発表時間：10分0秒",
  );
});
