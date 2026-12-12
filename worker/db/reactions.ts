import { and, asc, count, eq } from "drizzle-orm";
import type { ExclamationReactions, MyReactions, ReactionCounts } from "@shared/exclamation";
import { EXCLAMATION_KIND_IDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import type { Db } from "./index";
import { exclamationReactions } from "./schema";

export type Reaction = {
  presentationId: string;
  exclamationId: string;
  kind: ExclamationKindId;
  audienceId: string;
};

// 行が増えたか減ったときだけ true を返す
export async function addReaction(db: Db, reaction: Reaction): Promise<boolean> {
  const result = await db.insert(exclamationReactions).values(reaction).onConflictDoNothing().run();
  return result.meta.changes > 0;
}

export async function removeReaction(db: Db, reaction: Reaction): Promise<boolean> {
  const { presentationId, exclamationId, kind, audienceId } = reaction;
  const result = await db
    .delete(exclamationReactions)
    .where(
      and(
        eq(exclamationReactions.presentationId, presentationId),
        eq(exclamationReactions.exclamationId, exclamationId),
        eq(exclamationReactions.kind, kind),
        eq(exclamationReactions.audienceId, audienceId),
      ),
    )
    .run();
  return result.meta.changes > 0;
}

export async function countReactions(
  db: Db,
  presentationId: string,
  exclamationId: string,
): Promise<ReactionCounts> {
  const rows = await db
    .select({ kind: exclamationReactions.kind, n: count() })
    .from(exclamationReactions)
    .where(
      and(
        eq(exclamationReactions.presentationId, presentationId),
        eq(exclamationReactions.exclamationId, exclamationId),
      ),
    )
    .groupBy(exclamationReactions.kind);
  return Object.fromEntries(rows.map(({ kind, n }) => [kind, n]));
}

export async function listReactions(
  db: Db,
  presentationId: string,
): Promise<ExclamationReactions[]> {
  const rows = await db
    .select({
      exclamationId: exclamationReactions.exclamationId,
      kind: exclamationReactions.kind,
      n: count(),
    })
    .from(exclamationReactions)
    .where(eq(exclamationReactions.presentationId, presentationId))
    .groupBy(exclamationReactions.exclamationId, exclamationReactions.kind)
    .orderBy(asc(exclamationReactions.exclamationId));
  const counts = new Map<string, ReactionCounts>();
  for (const { exclamationId, kind, n } of rows) {
    counts.set(exclamationId, { ...counts.get(exclamationId), [kind]: n });
  }
  return [...counts].map(([exclamationId, value]) => ({ exclamationId, counts: value }));
}

export async function listMyReactions(
  db: Db,
  presentationId: string,
  audienceId: string,
): Promise<MyReactions[]> {
  const rows = await db
    .select({ exclamationId: exclamationReactions.exclamationId, kind: exclamationReactions.kind })
    .from(exclamationReactions)
    .where(
      and(
        eq(exclamationReactions.presentationId, presentationId),
        eq(exclamationReactions.audienceId, audienceId),
      ),
    )
    .orderBy(asc(exclamationReactions.exclamationId));
  const kinds = new Map<string, ExclamationKindId[]>();
  for (const { exclamationId, kind } of rows) {
    kinds.set(exclamationId, [...(kinds.get(exclamationId) ?? []), kind]);
  }
  // 種類は定義の順に並べる
  return [...kinds].map(([exclamationId, value]) => ({
    exclamationId,
    kinds: EXCLAMATION_KIND_IDS.filter((kind) => value.includes(kind)),
  }));
}
