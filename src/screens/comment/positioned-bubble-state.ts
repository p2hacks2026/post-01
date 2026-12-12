import type { Exclamation } from "@shared/exclamation";

export const AUTO_BUBBLE_DURATION_MS = 3000;
const HOVER_DWELL_DURATION_MS = 500;

type DotHover =
  | { id: string; phase: "waiting"; showAt: number }
  | { id: string; phase: "shown" | "textless" };

export type PositionedBubbleState = {
  viewingSlide: number | null;
  // 表示中の新着だけを持ち、3秒たったものから取り除く
  autoShown: ReadonlyMap<string, number>;
  dotHover: DotHover | null;
  hoveredCommentId: string | null;
  pinnedId: string | null;
};

export function createPositionedBubbleState(viewingSlide: number | null): PositionedBubbleState {
  return {
    viewingSlide,
    autoShown: new Map(),
    dotHover: null,
    hoveredCommentId: null,
    pinnedId: null,
  };
}

export function onExclamationArrived(
  state: PositionedBubbleState,
  exclamation: Exclamation,
  now: number,
): PositionedBubbleState {
  const { id, slideNumber, position, text } = exclamation;
  if (
    slideNumber !== state.viewingSlide ||
    position === null ||
    !text?.trim() ||
    state.autoShown.has(id)
  )
    return state;
  return { ...state, autoShown: new Map(state.autoShown).set(id, now + AUTO_BUBBLE_DURATION_MS) };
}

// 点に入ったときと、その中でポインターが動いたときに静止時間を測り直す
export function hoverDot(
  state: PositionedBubbleState,
  id: string,
  hasText: boolean,
  now: number,
): PositionedBubbleState {
  if (state.dotHover?.id === id && state.dotHover.phase !== "waiting") return state;
  const dotHover: DotHover = hasText
    ? { id, phase: "waiting", showAt: now + HOVER_DWELL_DURATION_MS }
    : { id, phase: "textless" };
  return { ...state, dotHover };
}

export function leaveDot(state: PositionedBubbleState, id: string): PositionedBubbleState {
  return state.dotHover?.id === id ? { ...state, dotHover: null } : state;
}

export function getNextTimerAt({ autoShown, dotHover }: PositionedBubbleState): number | null {
  let next = dotHover?.phase === "waiting" ? dotHover.showAt : null;
  for (const expiresAt of autoShown.values()) {
    if (next === null || expiresAt < next) next = expiresAt;
  }
  return next;
}

export function tickPositionedBubbles(
  state: PositionedBubbleState,
  now: number,
): PositionedBubbleState {
  const { dotHover } = state;
  return {
    ...state,
    autoShown: new Map([...state.autoShown].filter(([, expiresAt]) => expiresAt > now)),
    dotHover:
      dotHover?.phase === "waiting" && dotHover.showAt <= now
        ? { id: dotHover.id, phase: "shown" }
        : dotHover,
  };
}

export function isHighlighted(state: PositionedBubbleState, id: string): boolean {
  return (
    state.pinnedId === id ||
    state.hoveredCommentId === id ||
    (state.dotHover?.phase === "shown" && state.dotHover.id === id)
  );
}
