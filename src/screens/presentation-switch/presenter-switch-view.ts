import type { DeliveredProgress } from "@shared/messages";

type ProgressStamp = Pick<DeliveredProgress, "state" | "startedAt">;

// 開始と発表に戻るたびに startedAt が変わるので、状態が一周して同じ値に戻っても見分けられる
export function sameProgressStamp(loaded: ProgressStamp, received: ProgressStamp): boolean {
  return loaded.state === received.state && loaded.startedAt === received.startedAt;
}

export type PresenterSwitchView = "screen" | "loading" | "failed";

// 引いた発表が届いた状態と開始の時刻のものになるまでは、画面を出さない
export function presenterSwitchView(
  loaded: ProgressStamp,
  received: ProgressStamp,
  reloadFailed: boolean,
): PresenterSwitchView {
  if (sameProgressStamp(loaded, received)) return "screen";
  return reloadFailed ? "failed" : "loading";
}
