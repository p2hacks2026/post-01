import type { DeliveredProgress } from "@shared/messages";
import { expect, test } from "vitest";
import { progressAfter } from "./presentation-progress";

const STARTED_AT = 1_000;

const presenting = (currentSlide: number): DeliveredProgress => ({
  state: "presenting",
  currentSlide,
  startedAt: STARTED_AT,
});

test("つないだ直後の snapshot で、状態と現在のスライドと開始の時刻を受け取る", () => {
  expect(
    progressAfter(null, {
      type: "snapshot",
      state: "presenting",
      currentSlide: 3,
      startedAt: STARTED_AT,
    }),
  ).toEqual(presenting(3));
});

test("準備中から発表中に変わると、1枚目のスライドの発表中になる", () => {
  const preparing = progressAfter(null, {
    type: "snapshot",
    state: "preparing",
    currentSlide: null,
    startedAt: null,
  });
  expect(preparing).toEqual({ state: "preparing", currentSlide: null, startedAt: null });
  expect(
    progressAfter(preparing, {
      type: "state_changed",
      state: "presenting",
      currentSlide: 1,
      startedAt: STARTED_AT,
    }),
  ).toEqual(presenting(1));
});

test("発表中から終了に変わると、最後に出していたスライドのまま終了になる", () => {
  expect(
    progressAfter(presenting(4), {
      type: "state_changed",
      state: "ended",
      currentSlide: 4,
      startedAt: STARTED_AT,
    }),
  ).toEqual({ state: "ended", currentSlide: 4, startedAt: STARTED_AT });
});

test("準備に戻ると、開始の時刻を持ったまま準備中になる", () => {
  expect(
    progressAfter(presenting(4), {
      type: "state_changed",
      state: "preparing",
      currentSlide: 4,
      startedAt: STARTED_AT,
    }),
  ).toEqual({ state: "preparing", currentSlide: 4, startedAt: STARTED_AT });
});

test("スライドを切り替えたメッセージでは、状態はそのままで現在のスライドだけが変わる", () => {
  expect(progressAfter(presenting(1), { type: "current_slide_changed", currentSlide: 2 })).toEqual(
    presenting(2),
  );
});

test("snapshot が届く前のスライドの切り替えは使わず、発表を引いた応答の値を使わせる", () => {
  expect(progressAfter(null, { type: "current_slide_changed", currentSlide: 2 })).toBeNull();
});

test("現在のスライドが null のメッセージでは、状態だけが変わり前のスライドのままになる", () => {
  expect(
    progressAfter(presenting(2), {
      type: "state_changed",
      state: "ended",
      currentSlide: null,
      startedAt: STARTED_AT,
    }),
  ).toEqual({ state: "ended", currentSlide: 2, startedAt: STARTED_AT });
});

test("状態もスライドも持たないメッセージでは変わらない", () => {
  const previous = presenting(2);
  expect(progressAfter(previous, { type: "slides_changed" })).toBe(previous);
  expect(progressAfter(previous, { type: "timer_changed", timerStartedAt: null })).toBe(previous);
  expect(progressAfter(null, { type: "slides_changed" })).toBeNull();
});
