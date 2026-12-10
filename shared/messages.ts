import type { Exclamation, ExclamationWords } from "./exclamation";
import type { PresentationProgress } from "./presentation";
import type { PresenterTimer } from "./timer";

export type ServerMessage =
  | ({ type: "snapshot" } & PresentationProgress)
  | ({ type: "state_changed" } & PresentationProgress)
  | { type: "current_slide_changed"; currentSlide: number }
  | { type: "exclamation_added"; exclamation: Exclamation }
  | ({ type: "exclamation_words_added" } & ExclamationWords)
  | ({ type: "timer_changed" } & PresenterTimer)
  | { type: "slides_changed" };
