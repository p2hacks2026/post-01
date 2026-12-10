import { useEffect, useEffectEvent } from "react";
import { slideStepForKey } from "./slide-keys";

// paused の間は、キーを止めずにそのまま通す
export function useSlideKeys({
  slideNumber,
  lastSlideNumber,
  onPrevious,
  onNext,
  paused,
}: {
  slideNumber: number;
  lastSlideNumber: number;
  onPrevious: () => void;
  onNext: () => void;
  paused: boolean;
}) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    const step = slideStepForKey(event);
    if (step === null || paused) return;
    // フォーカスのあるボタンに Space が届くと押されるので、keyup も含めて先に止める
    event.preventDefault();
    event.stopPropagation();
    if (event.type !== "keydown") return;
    if (step < 0 && slideNumber > 1) onPrevious();
    if (step > 0 && slideNumber < lastSlideNumber) onNext();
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
