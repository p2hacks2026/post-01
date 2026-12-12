import { useEffect, useState } from "react";
import {
  createSlideAnimationState,
  expireSlideAnimations,
  nextExpiryAt,
  onExclamationArrived,
  onSlideChange,
  type SlideAnimation,
  type SlideAnimationState,
} from "./slide-animation-state";
import type { ArrivedExclamation } from "./useExclamationBubbles";

type HookState = {
  animations: SlideAnimationState;
  processedArrivalIds: ReadonlySet<string>;
};

// スライドの上に出している、置かれた直後のアニメーション。
// arrivedExclamations は新しく届いた「！」で、同じ id は1回だけ扱う
export function useSlideAnimations(
  slideNumber: number,
  arrivedExclamations: readonly ArrivedExclamation[] | undefined,
  commentHoldMs: number,
): readonly SlideAnimation[] {
  const [hookState, setHookState] = useState<HookState>(() => ({
    animations: createSlideAnimationState(slideNumber),
    processedArrivalIds: new Set(),
  }));

  // スライドの切り替えと新しく届いた「！」を、effect を待たずに反映する
  let animations = onSlideChange(hookState.animations, slideNumber);
  let processed: Set<string> | null = null;
  for (const { exclamation, arrivedAt } of arrivedExclamations ?? []) {
    if ((processed ?? hookState.processedArrivalIds).has(exclamation.id)) continue;
    processed ??= new Set(hookState.processedArrivalIds);
    processed.add(exclamation.id);
    animations = onExclamationArrived(animations, exclamation, arrivedAt, commentHoldMs);
  }
  if (animations !== hookState.animations || processed !== null) {
    setHookState({ animations, processedArrivalIds: processed ?? hookState.processedArrivalIds });
  }

  const expiryAt = nextExpiryAt(animations);
  useEffect(() => {
    if (expiryAt === null) return;
    const timer = window.setTimeout(
      () =>
        setHookState((current) => ({
          ...current,
          animations: expireSlideAnimations(
            current.animations,
            Math.max(expiryAt, performance.now()),
          ),
        })),
      Math.max(0, expiryAt - performance.now()),
    );
    return () => window.clearTimeout(timer);
  }, [expiryAt]);

  return animations.animations;
}
