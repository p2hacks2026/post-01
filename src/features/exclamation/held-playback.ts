import type { ExclamationKindId } from "@shared/exclamation-kinds";
import { ANIMATION_HOLD_FRAME, EXCLAMATION_KIND_ANIMATIONS } from "./kind-animations";

// 止めるコマを行き過ぎる量と戻る量。アニメーションの長さに対する割合
const OVERSHOOT_RATIO = 0.05;
// 行き過ぎる（戻ってから進み始める）時間。この時間だと、ふつうの速さの再生と速さがつながる
const OVERSHOOT_MS = 150;
// 行き過ぎたコマから止めるコマへ戻る（止めるコマから少し戻る）時間
const SETTLE_MS = 200;

function easeIn(t: number) {
  return t * t;
}
function easeOut(t: number) {
  return 1 - (1 - t) * (1 - t);
}
function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
}

function timeline(kind: ExclamationKindId, holdMs: number) {
  const { fr, ip, op } = EXCLAMATION_KIND_ANIMATIONS[kind];
  const lastFrame = op - ip - 1;
  const holdFrame = ANIMATION_HOLD_FRAME[kind];
  const msPerFrame = 1000 / fr;
  const reachedAt = holdFrame * msPerFrame;
  // 止めるコマに落ち着く前に holdMs が過ぎても、落ち着いてから続きを再生する
  const releasedAt = Math.max(holdMs, reachedAt + OVERSHOOT_MS + SETTLE_MS);
  const resumedAt = releasedAt + SETTLE_MS + OVERSHOOT_MS;
  return {
    msPerFrame,
    lastFrame,
    holdFrame,
    overshoot: (op - ip) * OVERSHOOT_RATIO,
    reachedAt,
    releasedAt,
    resumedAt,
    endsAt: resumedAt + (lastFrame - holdFrame) * msPerFrame,
  };
}

// 始めてから elapsedMs たったときに描くコマ。止めるコマを少し行き過ぎてから戻って止まり、
// holdMs たつと、少し戻ってから最後まで再生する
export function heldFrameAt(kind: ExclamationKindId, holdMs: number, elapsedMs: number) {
  const t = timeline(kind, holdMs);
  if (elapsedMs < t.reachedAt) return Math.max(0, elapsedMs) / t.msPerFrame;
  const sinceReached = elapsedMs - t.reachedAt;
  if (sinceReached < OVERSHOOT_MS) {
    return t.holdFrame + t.overshoot * easeOut(sinceReached / OVERSHOOT_MS);
  }
  if (sinceReached < OVERSHOOT_MS + SETTLE_MS) {
    return t.holdFrame + t.overshoot * (1 - easeInOut((sinceReached - OVERSHOOT_MS) / SETTLE_MS));
  }
  if (elapsedMs < t.releasedAt) return t.holdFrame;
  const sinceReleased = elapsedMs - t.releasedAt;
  if (sinceReleased < SETTLE_MS) {
    return t.holdFrame - t.overshoot * easeInOut(sinceReleased / SETTLE_MS);
  }
  if (elapsedMs < t.resumedAt) {
    return t.holdFrame - t.overshoot * (1 - easeIn((sinceReleased - SETTLE_MS) / OVERSHOOT_MS));
  }
  return Math.min(t.lastFrame, t.holdFrame + (elapsedMs - t.resumedAt) / t.msPerFrame);
}

// 止めるコマに落ち着いてから、続きの再生に戻り始めるまで。この間はキャラクターを揺らす
export function heldSwayWindowMs(kind: ExclamationKindId, holdMs: number) {
  const t = timeline(kind, holdMs);
  return { startsAt: t.reachedAt + OVERSHOOT_MS + SETTLE_MS, endsAt: t.releasedAt };
}

// 止める時間を入れた、始めてから最後のコマまでの時間
export function heldAnimationDurationMs(kind: ExclamationKindId, holdMs: number) {
  return timeline(kind, holdMs).endsAt;
}
