import type { ServerMessage } from "@shared/messages";
import type { PresentationProgress } from "@shared/presentation";

// snapshot か state_changed が届くまでは null のままにし、null の現在のスライドが届いたときは前のスライドのままにする
export function progressAfter(
  previous: PresentationProgress | null,
  message: ServerMessage,
): PresentationProgress | null {
  switch (message.type) {
    case "snapshot":
    case "state_changed":
      return {
        state: message.state,
        currentSlide: message.currentSlide ?? previous?.currentSlide ?? null,
      };
    case "current_slide_changed":
      return previous && { ...previous, currentSlide: message.currentSlide };
    case "exclamation_added":
    case "exclamation_words_added":
    case "timer_changed":
    case "slides_changed":
      return previous;
  }
}
