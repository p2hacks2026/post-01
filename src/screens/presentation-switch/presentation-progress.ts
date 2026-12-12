import type { DeliveredProgress, ServerMessage } from "@shared/messages";

// null の現在のスライドが届いたときは、前のスライドのままにする
export function progressAfter(
  previous: DeliveredProgress | null,
  message: ServerMessage,
): DeliveredProgress | null {
  switch (message.type) {
    case "snapshot":
    case "state_changed":
      return {
        state: message.state,
        currentSlide: message.currentSlide ?? previous?.currentSlide ?? null,
        startedAt: message.startedAt,
      };
    case "current_slide_changed":
      return previous && { ...previous, currentSlide: message.currentSlide };
    case "exclamation_added":
    case "exclamation_words_added":
    case "exclamation_reactions_changed":
    case "timer_changed":
    case "slides_changed":
      return previous;
  }
}
