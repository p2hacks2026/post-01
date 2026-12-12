import { expect, test } from "vitest";
import { heldAnimationDurationMs, heldFrameAt, heldSwayWindowMs } from "./held-playback";
import { ANIMATION_HOLD_FRAME, animationDurationMs } from "./kind-animations";

// ワァ！は30コマ毎秒の45コマで、26コマ目で止める。行き過ぎと戻りは 2.25 コマ
const HOLD_FRAME = ANIMATION_HOLD_FRAME.wa;
const REACHED_AT = (HOLD_FRAME / 30) * 1000;
const HOLD_MS = 3000;

test("止めるコマまでは、ふつうの速さで進む", () => {
  expect(heldFrameAt("wa", HOLD_MS, 0)).toBe(0);
  expect(heldFrameAt("wa", HOLD_MS, 500)).toBeCloseTo(15);
});

test("止めるコマを 5% 行き過ぎてから、止めるコマに戻る", () => {
  expect(heldFrameAt("wa", HOLD_MS, REACHED_AT + 150)).toBeCloseTo(HOLD_FRAME + 2.25);
  expect(heldFrameAt("wa", HOLD_MS, REACHED_AT + 350)).toBeCloseTo(HOLD_FRAME);
});

test("文章を出している間は、止めるコマのまま動かない", () => {
  expect(heldFrameAt("wa", HOLD_MS, REACHED_AT + 350)).toBe(HOLD_FRAME);
  expect(heldFrameAt("wa", HOLD_MS, HOLD_MS - 1)).toBe(HOLD_FRAME);
});

test("止める時間が過ぎると、5% 戻ってから最後のコマまで進む", () => {
  expect(heldFrameAt("wa", HOLD_MS, HOLD_MS + 200)).toBeCloseTo(HOLD_FRAME - 2.25);
  expect(heldFrameAt("wa", HOLD_MS, HOLD_MS + 350)).toBeCloseTo(HOLD_FRAME);
  const duration = heldAnimationDurationMs("wa", HOLD_MS);
  expect(heldFrameAt("wa", HOLD_MS, duration)).toBe(44);
  expect(heldFrameAt("wa", HOLD_MS, duration + 1000)).toBe(44);
});

test("コマは途中で飛ばない", () => {
  const duration = heldAnimationDurationMs("wa", HOLD_MS);
  for (let ms = 1; ms <= duration; ms++) {
    const step = Math.abs(heldFrameAt("wa", HOLD_MS, ms) - heldFrameAt("wa", HOLD_MS, ms - 1));
    // ふつうの速さは 1ms に 0.03 コマ
    expect(step).toBeLessThanOrEqual(0.031);
  }
});

test("止めるコマに落ち着く前に止める時間が過ぎても、落ち着いてから続きを再生する", () => {
  expect(heldFrameAt("wa", 100, REACHED_AT + 350)).toBeCloseTo(HOLD_FRAME);
  expect(heldFrameAt("wa", 100, REACHED_AT + 550)).toBeCloseTo(HOLD_FRAME - 2.25);
});

test("長さは、止めない再生より、止めた時間と行き過ぎ・戻りの分だけ長い", () => {
  const frameMs = 1000 / 30;
  // 止めない再生は45コマ分、止める再生は最後のコマ（44コマ目）に着くまでを数える
  expect(heldAnimationDurationMs("wa", HOLD_MS)).toBeCloseTo(
    animationDurationMs("wa") - frameMs + (HOLD_MS - REACHED_AT) + 350,
  );
});

test("揺れるのは、止めるコマに落ち着いてから続きの再生に戻り始めるまで", () => {
  expect(heldSwayWindowMs("wa", HOLD_MS)).toEqual({ startsAt: REACHED_AT + 350, endsAt: HOLD_MS });
});
