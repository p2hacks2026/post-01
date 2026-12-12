import type { Exclamation, ExclamationPosition } from "@shared/exclamation";
import {
  MAX_ANIMATION_STARTS_PER_SECOND,
  MAX_VISIBLE_ANIMATIONS,
} from "../../features/exclamation/animation-limits";
import { heldAnimationDurationMs } from "../../features/exclamation/held-playback";
import { animationDurationMs } from "../../features/exclamation/kind-animations";
import { isPositionedComment } from "./positioned-bubble-state";

export type SlideAnimation = Pick<Exclamation, "id" | "kind"> & {
  position: ExclamationPosition;
  // 位置つきのコメントは、文章が出ている間この時間だけ止める。リアクションは止めないので付けない
  holdMs?: number;
  expiresAt: number;
};

export type SlideAnimationState = {
  viewingSlide: number;
  animations: readonly SlideAnimation[];
  // スライドが替わっても、直近1秒に始めた件数を数える
  recentStarts: readonly number[];
};

export function createSlideAnimationState(viewingSlide: number): SlideAnimationState {
  return { viewingSlide, animations: [], recentStarts: [] };
}

// 見ているスライドが替わったら、前のスライドのアニメーションを消す。戻っても点だけにする
export function onSlideChange(
  state: SlideAnimationState,
  viewingSlide: number,
): SlideAnimationState {
  if (state.viewingSlide === viewingSlide) return state;
  return { ...state, viewingSlide, animations: [] };
}

// 今見ているスライドに置かれたリアクションと位置つきのコメントに、アニメーションを始める。
// commentHoldMs は位置つきのコメントの文章を出しておく時間で、0 以下なら止めない
export function onExclamationArrived(
  state: SlideAnimationState,
  { id, slideNumber, kind, position, text }: Exclamation,
  now: number,
  commentHoldMs: number,
): SlideAnimationState {
  if (slideNumber !== state.viewingSlide || position === null) return state;
  const starts = state.recentStarts.filter((time) => time > now - 1000);
  if (starts.length >= MAX_ANIMATION_STARTS_PER_SECOND) return state;
  const holdMs =
    commentHoldMs > 0 && isPositionedComment({ position, text }) ? commentHoldMs : undefined;
  const duration =
    holdMs === undefined ? animationDurationMs(kind) : heldAnimationDurationMs(kind, holdMs);
  return {
    ...state,
    recentStarts: [...starts, now],
    animations: [
      ...state.animations,
      { id, kind, position, holdMs, expiresAt: now + duration },
    ].slice(-MAX_VISIBLE_ANIMATIONS),
  };
}

export function expireSlideAnimations(
  state: SlideAnimationState,
  now: number,
): SlideAnimationState {
  const animations = state.animations.filter((item) => item.expiresAt > now);
  return animations.length === state.animations.length ? state : { ...state, animations };
}

// 次にアニメーションが終わる時刻。出していなければ null
export function nextExpiryAt(state: SlideAnimationState): number | null {
  return state.animations.length === 0
    ? null
    : Math.min(...state.animations.map((item) => item.expiresAt));
}
