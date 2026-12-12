import { expect, test } from "vitest";
import { presenterSwitchView, sameProgressStamp } from "./presenter-switch-view";

const preparing = { state: "preparing", startedAt: null } as const;
const started = { state: "preparing", startedAt: 1_000 } as const;
const presenting = { state: "presenting", startedAt: 1_000 } as const;

test("引いた発表の状態と開始の時刻が届いた値と同じなら、画面を出す", () => {
  expect(presenterSwitchView(started, started, false)).toBe("screen");
});

test("状態が違えば、引き直しを待つ", () => {
  expect(sameProgressStamp(started, presenting)).toBe(false);
  expect(presenterSwitchView(started, presenting, false)).toBe("loading");
});

test("状態が一周して同じでも、開始の時刻が違えば引き直しを待つ", () => {
  expect(sameProgressStamp(preparing, started)).toBe(false);
  expect(presenterSwitchView(preparing, started, false)).toBe("loading");
});

test("引き直しを待つ間に引き直しが失敗していれば、失敗を出す", () => {
  expect(presenterSwitchView(preparing, started, true)).toBe("failed");
});

test("引いた発表が届いた値と同じなら、前の引き直しの失敗は出さない", () => {
  expect(presenterSwitchView(started, started, true)).toBe("screen");
});
