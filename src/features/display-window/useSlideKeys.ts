import { useEffect, useEffectEvent } from "react";
import { slideDirectionOf } from "./slide-keys";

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
    const direction = slideDirectionOf(event);
    if (direction === null || paused) return;
    // フォーカスのあるボタンに Space が届くと押されるので、keyup も含めて先に止める
    event.preventDefault();
    event.stopPropagation();
    if (event.type !== "keydown") return;
    if (direction === "previous" && slideNumber > 1) onPrevious();
    if (direction === "next" && slideNumber < lastSlideNumber) onNext();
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
