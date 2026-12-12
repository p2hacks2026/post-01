import type { ExclamationKindId } from "@shared/exclamation-kinds";
import lottie from "lottie-web/build/player/lottie_light";
import { type CSSProperties, useEffect, useEffectEvent, useRef } from "react";
import { heldAnimationDurationMs, heldFrameAt } from "./held-playback";
import { EXCLAMATION_KIND_ANIMATIONS, type LottieAnimationData } from "./kind-animations";

// 種類の Lottie を1回再生する。startAtMs を渡すと、その時点から再生する。
// holdMs を渡すと、スライドの上の JSON を、完全に出現したコマで holdMs たつまで止めてから最後まで再生する。
// onComplete は最後のコマまで再生したときに呼ぶ。loop か holdMs を渡したときは呼ばない
export function KindAnimation({
  kind,
  animations = EXCLAMATION_KIND_ANIMATIONS,
  startAtMs = 0,
  loop = false,
  holdMs,
  onComplete,
  style,
}: {
  kind: ExclamationKindId;
  animations?: Record<ExclamationKindId, LottieAnimationData>;
  startAtMs?: number;
  loop?: boolean;
  holdMs?: number;
  onComplete?: () => void;
  style?: CSSProperties;
}) {
  const container = useRef<HTMLDivElement>(null);
  const complete = useEffectEvent(() => onComplete?.());
  useEffect(() => {
    if (!container.current) return;
    const animation = lottie.loadAnimation({
      container: container.current,
      renderer: "svg",
      loop,
      autoplay: holdMs === undefined,
      animationData: animations[kind],
    });
    animation.addEventListener("complete", complete);
    let frameRequest: number | undefined;
    if (holdMs !== undefined) {
      const startedAt = performance.now() - startAtMs;
      const duration = heldAnimationDurationMs(kind, holdMs);
      const draw = () => {
        const elapsed = performance.now() - startedAt;
        animation.goToAndStop(heldFrameAt(kind, holdMs, elapsed), true);
        frameRequest = elapsed < duration ? requestAnimationFrame(draw) : undefined;
      };
      draw();
    } else if (startAtMs >= 1000 / animations[kind].fr) {
      // 1コマに満たない遅れは追いつかなくてよい
      const seek = () => animation.goToAndPlay(startAtMs, false);
      if (animation.isLoaded) seek();
      else animation.addEventListener("DOMLoaded", seek);
    }
    return () => {
      if (frameRequest !== undefined) cancelAnimationFrame(frameRequest);
      animation.destroy();
    };
  }, [kind, animations, loop, startAtMs, holdMs]);
  return <div ref={container} aria-hidden="true" style={style} />;
}
