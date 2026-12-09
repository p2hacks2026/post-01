import { formatElapsedTime } from "./elapsed-time";
import type { Exclamation } from "./mock-presenter-api";
import type { PresenterToolExclamation } from "./PresenterToolScreen";

// 一覧の取得と WebSocket の配信で同じ「！」が届くので、ID で重複を除き、送られた順に並べる
export function mergeExclamations(current: Exclamation[], incoming: Exclamation[]): Exclamation[] {
  const byId = new Map(current.map((exclamation) => [exclamation.id, exclamation]));
  for (const exclamation of incoming) byId.set(exclamation.id, exclamation);
  return [...byId.values()].sort((a, b) => a.sentAt - b.sentAt);
}

// 「！」の見せ方が決まるまでは、現在のスライドの「！」だけを出す（#63 の未決の項目）
export function toScreenExclamations(
  exclamations: Exclamation[],
  currentSlide: number,
  timeOrigin: number,
): PresenterToolExclamation[] {
  return exclamations
    .filter((exclamation) => exclamation.slideNumber === currentSlide)
    .map(({ id, kind, username, text, sentAt }) => ({
      id,
      kind,
      username,
      text,
      time: formatElapsedTime(sentAt - timeOrigin),
    }));
}
