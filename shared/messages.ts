import type { Exclamation, ExclamationReactions, ExclamationWords } from "./exclamation";
import type { PresentationProgress } from "./presentation";
import type { PresenterTimer } from "./timer";

// 一度開始した発表かを画面が発表を引き直さずに見分けられるよう、最後に発表中になった時刻も配る
export type DeliveredProgress = PresentationProgress & { startedAt: number | null };

export type ServerMessage =
  | ({ type: "snapshot" } & DeliveredProgress)
  | ({ type: "state_changed" } & DeliveredProgress)
  | { type: "current_slide_changed"; currentSlide: number }
  | { type: "exclamation_added"; exclamation: Exclamation }
  | ({ type: "exclamation_words_added" } & ExclamationWords)
  | ({ type: "exclamation_reactions_changed" } & ExclamationReactions)
  | ({ type: "timer_changed" } & PresenterTimer)
  | { type: "slides_changed" };
