import type {
  AudienceExclamationList,
  ExclamationReactions,
  ReactionCounts,
} from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";

// コメントの ID ごとの、付いたリアクションの件数と、自分が付けた種類
export type CommentReactions = {
  counts: ReadonlyMap<string, ReactionCounts>;
  mine: ReadonlyMap<string, ReadonlySet<ExclamationKindId>>;
};

export const NO_REACTIONS: CommentReactions = { counts: new Map(), mine: new Map() };

const NO_KINDS: ReadonlySet<ExclamationKindId> = new Set();

export function countsOf(reactions: CommentReactions, exclamationId: string): ReactionCounts {
  return reactions.counts.get(exclamationId) ?? {};
}

export function mineOf(
  reactions: CommentReactions,
  exclamationId: string,
): ReadonlySet<ExclamationKindId> {
  return reactions.mine.get(exclamationId) ?? NO_KINDS;
}

// 一覧の件数と自分が付けた種類で、すべてを置き換える
export function reactionsFromList(
  list: Pick<AudienceExclamationList, "reactions" | "myReactions">,
): CommentReactions {
  return {
    counts: new Map(list.reactions.map((item) => [item.exclamationId, item.counts])),
    mine: new Map(list.myReactions.map((item) => [item.exclamationId, new Set(item.kinds)])),
  };
}

// 届いた件数は、そのコメントの全種類の件数なので、先に変えた分ごと置き換える
export function applyReactionsChanged(
  current: CommentReactions,
  { exclamationId, counts }: ExclamationReactions,
): CommentReactions {
  return { ...current, counts: new Map(current.counts).set(exclamationId, counts) };
}

// 押したときに付けるか外し、断られたら逆を呼んで戻す。自分が付けた種類と食い違う操作は何も変えない
export function setMyReaction(
  current: CommentReactions,
  exclamationId: string,
  kind: ExclamationKindId,
  on: boolean,
): CommentReactions {
  const mine = mineOf(current, exclamationId);
  if (mine.has(kind) === on) return current;

  const nextMine = new Set(mine);
  if (on) nextMine.add(kind);
  else nextMine.delete(kind);

  const counts = { ...countsOf(current, exclamationId) };
  const count = (counts[kind] ?? 0) + (on ? 1 : -1);
  if (count > 0) counts[kind] = count;
  else delete counts[kind];

  return {
    counts: new Map(current.counts).set(exclamationId, counts),
    mine: new Map(current.mine).set(exclamationId, nextMine),
  };
}
