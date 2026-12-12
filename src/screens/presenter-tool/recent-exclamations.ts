import type { Exclamation, ExclamationReactions, ReactionCounts } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import { formatDuration } from "./elapsed-time";
import type { RecentExclamation } from "./RecentExclamations";

export type TextlessExclamationGroup = {
  id: string;
  kind: ExclamationKindId;
  count: number;
};

export const MAX_TEXTLESS_EXCLAMATION_GROUPS = 16;

function hasExclamationText(item: Exclamation): item is Exclamation & { text: string } {
  return Boolean(item.text?.trim());
}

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
    .filter(hasExclamationText)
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

// 文章のない「！」を新着順に並べ、連続する同じ種類を1つのグループにまとめる。
// グループの id はその連続で一番古い「！」の id を使い、連打で件数が増えても同一要素として追跡できるようにする
export function textlessExclamationGroups(
  exclamations: readonly Exclamation[],
  maxGroups = MAX_TEXTLESS_EXCLAMATION_GROUPS,
): TextlessExclamationGroup[] {
  const chronological = exclamations
    .filter((item) => !hasExclamationText(item))
    .toSorted((a, b) => a.sentAt - b.sentAt);

  const groups: TextlessExclamationGroup[] = [];
  for (const item of chronological) {
    const last = groups.at(-1);
    if (last && last.kind === item.kind) {
      last.count += 1;
    } else {
      groups.push({ id: item.id, kind: item.kind, count: 1 });
    }
  }

  return groups.reverse().slice(0, maxGroups);
}
