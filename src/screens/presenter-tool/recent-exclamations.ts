import type { Exclamation } from "@shared/exclamation";
import { formatDuration } from "./elapsed-time";
import type { RecentExclamation } from "./RecentExclamations";

// 一覧で取った「！」と WebSocket で届いた「！」には、同じ ID のものが入ることがある
export function addExclamations(
  current: readonly Exclamation[],
  incoming: readonly Exclamation[],
): Exclamation[] {
  return [...new Map([...current, ...incoming].map((item) => [item.id, item])).values()];
}

export function recentExclamations(
  exclamations: readonly Exclamation[],
  currentSlide: number,
  timeOrigin: number | null,
): RecentExclamation[] {
  return exclamations
    .filter((item) => item.slideNumber === currentSlide)
    .sort((a, b) => b.sentAt - a.sentAt)
    .map(({ id, kind, text, username, sentAt }) => ({
      id,
      kind,
      text,
      username,
      presentationTime:
        timeOrigin === null || sentAt < timeOrigin ? "開始前" : formatDuration(sentAt - timeOrigin),
    }));
}
