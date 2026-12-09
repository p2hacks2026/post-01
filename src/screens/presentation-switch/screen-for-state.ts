import type { PresentationState } from "@shared/presentation";

export type PresenterScreen = "presentation-setup" | "presenter-tool" | "review";
export type JoinScreen =
  | { screen: "start"; state: "preparing" | "presenting" }
  | { screen: "read-only-comment" };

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
  return state === "ended" ? { screen: "read-only-comment" } : { screen: "start", state };
}
