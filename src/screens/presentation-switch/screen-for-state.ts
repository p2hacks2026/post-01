import type { PresentationState } from "@shared/presentation";

export type PresenterScreen = "presentation-setup" | "presenter-tool" | "review";
export type JoinScreen = "start" | "read-only-comment";

export function presenterScreenFor(state: PresentationState): PresenterScreen {
  switch (state) {
    case "preparing":
      return "presentation-setup";
    case "presenting":
      return "presenter-tool";
    case "ended":
      return "review";
  }
}

// 終了した発表は参加の記録の有無にかかわらず、スタート画面を出さない
export function joinScreenFor(state: PresentationState): JoinScreen {
  return state === "ended" ? "read-only-comment" : "start";
}
