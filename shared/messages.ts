import type { Exclamation } from "./exclamation";
import type { PresentationProgress } from "./presentation";

export type ServerMessage =
  | { type: "connected" }
  | ({ type: "snapshot" } & PresentationProgress)
  | ({ type: "state_changed" } & PresentationProgress)
  | { type: "current_slide_changed"; currentSlide: number }
  | { type: "exclamation_added"; exclamation: Exclamation };
