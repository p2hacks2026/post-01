import { expect, test } from "vitest";
import { elapsedTime, formatDuration } from "./elapsed-time";

const STARTED_AT = Date.UTC(2026, 11, 10, 10, 0, 0);

test("経過時間を始めていないときは、表示する時間がない", () => {
  expect(elapsedTime(null, STARTED_AT)).toBeNull();
});

test("始めた時刻と今の時刻だけで決まるので、再読み込みしても数え直さない", () => {
  expect(elapsedTime(STARTED_AT, STARTED_AT + 65_000)).toBe("01:05");
});

test("秒が変わる直前までは、前の秒を出す", () => {
  expect(elapsedTime(STARTED_AT, STARTED_AT + 999)).toBe("00:00");
  expect(elapsedTime(STARTED_AT, STARTED_AT + 1000)).toBe("00:01");
});

test("端末の時計が始めた時刻より前のときは、00:00 を出す", () => {
  expect(elapsedTime(STARTED_AT, STARTED_AT - 5000)).toBe("00:00");
});

test("60分を超えても、分の桁をそのまま増やす", () => {
  expect(formatDuration((75 * 60 + 5) * 1000)).toBe("75:05");
});
