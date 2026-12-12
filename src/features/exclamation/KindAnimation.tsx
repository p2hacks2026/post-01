import type { ExclamationKindId } from "@shared/exclamation-kinds";
import lottie from "lottie-web/build/player/lottie_light";
import { type CSSProperties, useEffect, useEffectEvent, useRef } from "react";
import { EXCLAMATION_KIND_ANIMATIONS, type LottieAnimationData } from "./kind-animations";

// 種類の Lottie を1回再生する。startAtMs を渡すと、その時点から再生する。
// onComplete は最後のコマまで再生したときに呼ぶ。loop を渡したときは呼ばない
export function KindAnimation({
  kind,
  animations = EXCLAMATION_KIND_ANIMATIONS,
  startAtMs = 0,
  loop = false,
  onComplete,
  style,
}: {
  kind: ExclamationKindId;
  animations?: Record<ExclamationKindId, LottieAnimationData>;
  startAtMs?: number;
  loop?: boolean;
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
      autoplay: true,
      // lottie-web は渡した JSON に関数を書き込むので、共有の JSON は渡さず写しを渡す
      animationData: structuredClone(animations[kind]),
    });
    animation.addEventListener("complete", complete);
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
