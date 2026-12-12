import type { Exclamation } from "@shared/exclamation";
import { useCallback, useEffect, useState } from "react";
import {
  createSlideAnimationState,
  expireSlideAnimations,
  nextExpiryAt,
  onExclamationArrived,
  onSlideChange,
} from "./slide-animation-state";

export function useSlideAnimations(viewingSlide: number | null, commentHoldMs: number) {
  const [state, setState] = useState(() => createSlideAnimationState(viewingSlide));
  if (state.viewingSlide !== viewingSlide) setState(onSlideChange(state, viewingSlide));

  const notifyAnimation = useCallback(
    (exclamation: Exclamation, now: number) => {
      setState((current) => onExclamationArrived(current, exclamation, now, commentHoldMs));
    },
    [commentHoldMs],
  );

  const expiryAt = nextExpiryAt(state);
  useEffect(() => {
    if (expiryAt === null) return;
    const timer = window.setTimeout(
      () =>
        setState((current) =>
          expireSlideAnimations(current, Math.max(expiryAt, performance.now())),
        ),
      Math.max(0, expiryAt - performance.now()),
    );
    return () => window.clearTimeout(timer);
  }, [expiryAt]);

  return { animations: state.animations, notifyAnimation };
}
