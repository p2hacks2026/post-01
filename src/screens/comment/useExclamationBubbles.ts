import type { Exclamation } from "@shared/exclamation";
import { useCallback, useEffect, useState } from "react";
import {
  createPositionedBubbleState,
  getNextTimerAt,
  isAutoShown,
  isBubbleVisible,
  isCommentHighlighted,
  isDotHighlighted,
  onCommentPointerEnter,
  onCommentPointerLeave,
  onDotPointerEnter,
  onDotPointerLeave,
  onExclamationArrived,
  onSlideChange,
  tickPositionedBubbles,
  type PositionedBubbleOptions,
  type PositionedBubbleState,
} from "./positioned-bubble-state";

export type ArrivedExclamation = {
  exclamation: Exclamation;
  // performance.now() 基準の受信時刻（ms）
  arrivedAt: number;
};

export type UseExclamationBubblesOptions = PositionedBubbleOptions & {
  // WebSocket 等で新しく届いた「！」の配列（初期一覧や過去分は入れない）
  arrivedExclamations?: readonly ArrivedExclamation[];
};

export type ExclamationBubbles = {
  state: PositionedBubbleState;
  // 文章の有無を問わず、現在スライド上でポインタが乗っている既存の「！」の ID（#365 のプレビュー非表示に使用）
  hoveredId: string | null;
  isBubbleVisible: (id: string) => boolean;
  isAutoShown: (id: string) => boolean;
  isDotHighlighted: (id: string) => boolean;
  isCommentHighlighted: (id: string) => boolean;
  setDotHovered: (id: string, hovered: boolean, hasComment?: boolean) => void;
  setCommentHovered: (id: string, hovered: boolean) => void;
  notifyArrived: (exclamation: Exclamation, arrivedAt?: number) => void;
};

export function nextHoveredExclamationId(
  currentId: string | null,
  targetId: string,
  hovered: boolean,
): string | null {
  return hovered ? targetId : currentId === targetId ? null : currentId;
}

type HookState = {
  bubbles: PositionedBubbleState;
  hoveredId: string | null;
  processedArrivalIds: ReadonlySet<string>;
};

function applyUnseenArrivals(
  state: HookState,
  arrivedExclamations: readonly ArrivedExclamation[] | undefined,
): HookState {
  if (arrivedExclamations === undefined || arrivedExclamations.length === 0) return state;
  let nextBubbles = state.bubbles;
  let nextProcessed: Set<string> | null = null;
  for (const item of arrivedExclamations) {
    if (state.processedArrivalIds.has(item.exclamation.id)) continue;
    if (nextProcessed === null) nextProcessed = new Set(state.processedArrivalIds);
    if (nextProcessed.has(item.exclamation.id)) continue;
    nextProcessed.add(item.exclamation.id);
    nextBubbles = onExclamationArrived(nextBubbles, item.exclamation, item.arrivedAt);
  }
  if (nextProcessed === null) return state;
  return { ...state, bubbles: nextBubbles, processedArrivalIds: nextProcessed };
}

// スライド上の位置つきコメントの3秒自動表示・0.2秒ホバー静止・コメント欄との相互強調・点ホバー状態を管理する
export function useExclamationBubbles(
  slideNumber: number,
  options?: UseExclamationBubblesOptions,
): ExclamationBubbles {
  const arrivedExclamations = options?.arrivedExclamations;
  const [hookState, setHookState] = useState<HookState>(() =>
    applyUnseenArrivals(
      {
        bubbles: createPositionedBubbleState(slideNumber, options),
        hoveredId: null,
        processedArrivalIds: new Set<string>(),
      },
      arrivedExclamations,
    ),
  );

  // スライド切り替えや新着到着を、effect を経由せず同期的に反映する
  let syncedState = hookState;
  if (syncedState.bubbles.viewingSlide !== slideNumber) {
    syncedState = {
      ...syncedState,
      bubbles: onSlideChange(syncedState.bubbles, slideNumber),
      hoveredId: null,
    };
  }
  syncedState = applyUnseenArrivals(syncedState, arrivedExclamations);
  if (syncedState !== hookState) {
    setHookState(syncedState);
  }

  const state = syncedState.bubbles;
  const nextTimerAt = getNextTimerAt(state);

  useEffect(() => {
    if (nextTimerAt === null) return;
    const delay = Math.max(0, nextTimerAt - performance.now());
    const timer = window.setTimeout(() => {
      const now = Math.max(nextTimerAt, performance.now());
      setHookState((current) => {
        const nextBubbles = tickPositionedBubbles(current.bubbles, now);
        return nextBubbles === current.bubbles ? current : { ...current, bubbles: nextBubbles };
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [nextTimerAt]);

  const setDotHovered = useCallback((id: string, hovered: boolean, hasComment = true) => {
    const now = performance.now();
    setHookState((current) => {
      const nextHoveredId = nextHoveredExclamationId(current.hoveredId, id, hovered);
      const nextBubbles = hovered
        ? hasComment
          ? onDotPointerEnter(current.bubbles, id, now)
          : current.bubbles
        : onDotPointerLeave(current.bubbles, id);
      if (nextHoveredId === current.hoveredId && nextBubbles === current.bubbles) return current;
      return { ...current, hoveredId: nextHoveredId, bubbles: nextBubbles };
    });
  }, []);

  const setCommentHovered = useCallback((id: string, hovered: boolean) => {
    setHookState((current) => {
      const nextBubbles = hovered
        ? onCommentPointerEnter(current.bubbles, id)
        : onCommentPointerLeave(current.bubbles, id);
      return nextBubbles === current.bubbles ? current : { ...current, bubbles: nextBubbles };
    });
  }, []);

  const notifyArrived = useCallback((exclamation: Exclamation, arrivedAt = performance.now()) => {
    setHookState((current) => applyUnseenArrivals(current, [{ exclamation, arrivedAt }]));
  }, []);

  return {
    state,
    hoveredId: syncedState.hoveredId,
    isBubbleVisible: (id) => isBubbleVisible(state, id),
    isAutoShown: (id) => isAutoShown(state, id),
    isDotHighlighted: (id) => isDotHighlighted(state, id),
    isCommentHighlighted: (id) => isCommentHighlighted(state, id),
    setDotHovered,
    setCommentHovered,
    notifyArrived,
  };
}
