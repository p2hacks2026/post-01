import type { Exclamation, ExclamationReactions, ReactionCounts } from "@shared/exclamation";
import { formatDuration } from "./elapsed-time";
import type { RecentExclamation } from "./RecentExclamations";

// 一覧で取った「！」と WebSocket で届いた「！」には、同じ ID のものが入ることがある
export function addExclamations(
  current: readonly Exclamation[],
  incoming: readonly Exclamation[],
): Exclamation[] {
  return [...new Map([...current, ...incoming].map((item) => [item.id, item])).values()];
}

export type ReactionCountsById = ReadonlyMap<string, ReactionCounts>;

// 一覧には件数が0件のコメントが入らないので、今の件数に足し合わせずに置き換える
export function reactionCountsFromList(
  reactions: readonly ExclamationReactions[],
): ReactionCountsById {
  return new Map(reactions.map(({ exclamationId, counts }) => [exclamationId, counts]));
}

export function changeReactionCounts(
  current: ReactionCountsById,
  { exclamationId, counts }: ExclamationReactions,
): ReactionCountsById {
  return new Map(current).set(exclamationId, counts);
}

export function recentExclamations(
  exclamations: readonly Exclamation[],
  timeOrigin: number | null,
  reactionCounts: ReactionCountsById,
): RecentExclamation[] {
  return exclamations
    .filter((item): item is Exclamation & { text: string } => Boolean(item.text?.trim()))
    .toSorted((a, b) => b.sentAt - a.sentAt)
    .map(({ id, slideNumber, kind, text, username, sentAt }) => ({
      id,
      slideNumber,
      kind,
      text,
      username,
      presentationTime:
        timeOrigin === null || sentAt < timeOrigin ? "開始前" : formatDuration(sentAt - timeOrigin),
      reactionCounts: reactionCounts.get(id) ?? {},
    }));
}
