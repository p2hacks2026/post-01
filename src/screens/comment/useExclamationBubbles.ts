import type { Exclamation } from "@shared/exclamation";
import { useCallback, useEffect, useState } from "react";
import {
  AUTO_BUBBLE_DURATION_MS,
  createPositionedBubbleState,
  getNextTimerAt,
  hoverDot,
  leaveDot,
  onExclamationArrived,
  tickPositionedBubbles,
} from "./positioned-bubble-state";

import { useSlideAnimations } from "./useSlideAnimations";

export type ExclamationBubbles = ReturnType<typeof useExclamationBubbles>;

export function useExclamationBubbles(viewingSlide: number | null) {
  const { animations, notifyAnimation } = useSlideAnimations(viewingSlide, AUTO_BUBBLE_DURATION_MS);
  const [state, setState] = useState(() => createPositionedBubbleState(viewingSlide));
  if (state.viewingSlide !== viewingSlide) {
    // コメント欄はページを切り替えても残る。点のホバー・固定・新着は引き継がない
    setState({
      ...createPositionedBubbleState(viewingSlide),
      hoveredCommentId: state.hoveredCommentId,
    });
  }

  const nextTimerAt = getNextTimerAt(state);
  useEffect(() => {
    if (nextTimerAt === null) return;
    const timer = window.setTimeout(
      () => {
        const now = Math.max(nextTimerAt, performance.now());
        setState((current) => tickPositionedBubbles(current, now));
      },
      Math.max(0, nextTimerAt - performance.now()),
    );
    return () => window.clearTimeout(timer);
  }, [nextTimerAt]);

  const notifyArrived = useCallback(
    (exclamation: Exclamation) => {
      const now = performance.now();
      setState((current) => onExclamationArrived(current, exclamation, now));
      notifyAnimation(exclamation, now);
    },
    [notifyAnimation],
  );

  return {
    state,
    animations,
    notifyArrived,
    setDotHovered(id: string, hovered: boolean, hasText: boolean) {
      const now = performance.now();
      setState((current) =>
        hovered ? hoverDot(current, id, hasText, now) : leaveDot(current, id),
      );
    },
    setCommentHovered: (id: string, hovered: boolean) => {
      setState((current) => {
        if (!hovered && current.hoveredCommentId !== id) return current;
        return { ...current, hoveredCommentId: hovered ? id : null };
      });
    },
    pin(id: string | null) {
      setState((current) => (current.pinnedId === id ? current : { ...current, pinnedId: id }));
    },
  };
}
