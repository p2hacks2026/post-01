import type { Exclamation } from "@shared/exclamation";
import { useCallback, useEffect, useState } from "react";
import {
  createPositionedBubbleState,
  getNextTimerAt,
  isAutoShown,
  isBubbleVisible,
  isCommentHighlighted,
  isDotHighlighted,
  onBackgroundPress,
  onCommentPointerEnter,
  onCommentPointerLeave,
  onDotPointerEnter,
  onDotPointerLeave,
  onDotPress,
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
  pinnedId: string | null;
  isBubbleVisible: (id: string) => boolean;
  isAutoShown: (id: string) => boolean;
  isDotHighlighted: (id: string) => boolean;
  isCommentHighlighted: (id: string) => boolean;
  setDotHovered: (id: string, hovered: boolean) => void;
  pin: (id: string) => void;
  unpin: () => void;
  setCommentHovered: (id: string, hovered: boolean) => void;
  notifyArrived: (exclamation: Exclamation, arrivedAt?: number) => void;
};

type HookState = {
  bubbles: PositionedBubbleState;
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
  return { bubbles: nextBubbles, processedArrivalIds: nextProcessed };
}

// スライド上の位置つきコメントの3秒自動表示・0.5秒ホバー静止・クリック固定・コメント欄との相互強調を管理する
export function useExclamationBubbles(
  slideNumber: number,
  options?: UseExclamationBubblesOptions,
): ExclamationBubbles {
  const arrivedExclamations = options?.arrivedExclamations;
  const [hookState, setHookState] = useState<HookState>(() =>
    applyUnseenArrivals(
      {
        bubbles: createPositionedBubbleState(slideNumber, options),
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

  const setDotHovered = useCallback((id: string, hovered: boolean) => {
    const now = performance.now();
    setHookState((current) => {
      const nextBubbles = hovered
        ? onDotPointerEnter(current.bubbles, id, now)
        : onDotPointerLeave(current.bubbles, id);
      return nextBubbles === current.bubbles ? current : { ...current, bubbles: nextBubbles };
    });
  }, []);

  const pin = useCallback((id: string) => {
    setHookState((current) => {
      const nextBubbles = onDotPress(current.bubbles, id);
      return nextBubbles === current.bubbles ? current : { ...current, bubbles: nextBubbles };
    });
  }, []);

  const unpin = useCallback(() => {
    setHookState((current) => {
      const nextBubbles = onBackgroundPress(current.bubbles);
      return nextBubbles === current.bubbles ? current : { ...current, bubbles: nextBubbles };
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
    pinnedId: state.pinnedDotId,
    isBubbleVisible: (id) => isBubbleVisible(state, id),
    isAutoShown: (id) => isAutoShown(state, id),
    isDotHighlighted: (id) => isDotHighlighted(state, id),
    isCommentHighlighted: (id) => isCommentHighlighted(state, id),
    setDotHovered,
    pin,
    unpin,
    setCommentHovered,
    notifyArrived,
  };
}
