import type { ExclamationKindId } from "@shared/exclamation-kinds";
import lottie from "lottie-web/build/player/lottie_light";
import { type CSSProperties, useEffect, useRef } from "react";
import { EXCLAMATION_KIND_ANIMATIONS, type LottieAnimationData } from "./kind-animations";

// 種類の Lottie を1回再生する。startAtMs を渡すと、その時点から再生する
export function KindAnimation({
  kind,
  animations = EXCLAMATION_KIND_ANIMATIONS,
  startAtMs = 0,
  loop = false,
  style,
}: {
  kind: ExclamationKindId;
  animations?: Record<ExclamationKindId, LottieAnimationData>;
  startAtMs?: number;
  loop?: boolean;
  style?: CSSProperties;
}) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!container.current) return;
    const animation = lottie.loadAnimation({
      container: container.current,
      renderer: "svg",
      loop,
      autoplay: true,
      animationData: animations[kind],
    });
    if (startAtMs >= 1000 / animations[kind].fr) {
      // 1コマに満たない遅れは追いつかなくてよい
      const seek = () => animation.goToAndPlay(startAtMs, false);
      if (animation.isLoaded) seek();
      else animation.addEventListener("DOMLoaded", seek);
    }
    return () => animation.destroy();
  }, [kind, animations, loop, startAtMs]);
  return <div ref={container} aria-hidden="true" style={style} />;
}
