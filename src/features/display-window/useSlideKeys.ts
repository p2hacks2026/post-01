import { useEffect, useEffectEvent, useRef } from "react";
import {
  type SlideKeys,
  type SlideStepIn,
  pressesKeyboardFocusedButton,
  slideStepOf,
} from "./slide-keys";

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
  const keyboardFocused = useRef<Element | null>(null);

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    const step = slideStepOf(event, keys);
    if (step === null || paused) return;
    const focused = keyboardFocused.current;
    if (
      pressesKeyboardFocusedButton(event.key, keys) &&
      focused !== null &&
      focused === event.target &&
      focused.closest("button") !== null
    ) {
      return;
    }
    // フォーカスのあるボタンに Space が届くと押されるので、keyup も含めて先に止める
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "keydown") onSwitchSlide(step);
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event);
    const onFocusIn = (event: FocusEvent) => {
      const { target } = event;
      keyboardFocused.current =
        target instanceof Element && target.matches(":focus-visible") ? target : null;
    };
    window.addEventListener("keydown", listener, true);
    window.addEventListener("keyup", listener, true);
    window.addEventListener("focusin", onFocusIn, true);
    return () => {
      window.removeEventListener("keydown", listener, true);
      window.removeEventListener("keyup", listener, true);
      window.removeEventListener("focusin", onFocusIn, true);
    };
  }, []);
}
