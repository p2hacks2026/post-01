import { useEffect, useEffectEvent } from "react";
import { type SlideKeys, type SlideStepIn, slideStepOf } from "./slide-keys";

// paused の間は、キーを止めずにそのまま通す
export function useSlideKeys<K extends SlideKeys>({
  keys,
  onSwitchSlide,
  paused,
}: {
  keys: K;
  onSwitchSlide: (step: SlideStepIn<K>) => void;
  paused: boolean;
}) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    const step = slideStepOf(event, keys);
    if (step === null || paused) return;
    // フォーカスのあるボタンに Space が届くと押されるので、keyup も含めて先に止める
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "keydown") onSwitchSlide(step);
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event);
    window.addEventListener("keydown", listener, true);
    window.addEventListener("keyup", listener, true);
    return () => {
      window.removeEventListener("keydown", listener, true);
      window.removeEventListener("keyup", listener, true);
    };
  }, []);
}
