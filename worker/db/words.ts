import { and, asc, count, desc, eq, inArray, or, sql } from "drizzle-orm";
import type { ExclamationWords, Word } from "@shared/exclamation";
import type { Db } from "./index";
import { randomToken } from "./presentations";
import { exclamationWords, words } from "./schema";

// 1回の INSERT で足した言葉は created_at が同じになるので、足した順は rowid で決める
const addedOrder = sql`${words}.rowid`;

// 既出の言葉は ID で、新しい言葉は表記で指す
export type WordChoice = { id: string } | { text: string };

// 件数の多い順（同数は新しい順）に limit 個を選び、足した順に並べて返す
export async function listFrequentWords(
  db: Db,
  presentationId: string,
  limit: number,
): Promise<Word[]> {
  const counts = db
    .select({ wordId: exclamationWords.wordId, n: count().as("n") })
    .from(exclamationWords)
    .where(eq(exclamationWords.presentationId, presentationId))
    .groupBy(exclamationWords.wordId)
    .as("counts");
  const rows = await db
    .select({ id: words.id, text: words.text, added: sql<number>`${addedOrder}` })
    .from(words)
    .leftJoin(counts, eq(counts.wordId, words.id))
    .where(eq(words.presentationId, presentationId))
    .orderBy(desc(sql`coalesce(${counts.n}, 0)`), desc(addedOrder))
    .limit(limit);
  return rows.toSorted((x, y) => x.added - y.added).map(({ id, text }) => ({ id, text }));
}

// 同じ表記の言葉が先に保存されていたらその言葉を使い、発表にない ID は使わない
export async function saveExclamationWords(
  db: Db,
  presentationId: string,
  exclamationId: string,
  choices: readonly WordChoice[],
): Promise<ExclamationWords> {
  const ids = [...new Set(choices.flatMap((choice) => ("id" in choice ? [choice.id] : [])))];
  const texts = [...new Set(choices.flatMap((choice) => ("text" in choice ? [choice.text] : [])))];
  if (texts.length > 0) {
    const createdAt = new Date();
    await db
      .insert(words)
      .values(texts.map((text) => ({ id: randomToken(), presentationId, text, createdAt })))
      .onConflictDoNothing({ target: [words.presentationId, words.text] });
  }
  const found = await db
    .select({ id: words.id, text: words.text })
    .from(words)
    .where(
      and(
        eq(words.presentationId, presentationId),
        or(inArray(words.id, ids), inArray(words.text, texts)),
      ),
    );
  const picked = new Map<string, Word>();
  for (const choice of choices) {
    const word = found.find((w) => ("id" in choice ? w.id === choice.id : w.text === choice.text));
    if (word) picked.set(word.id, word);
  }
  const saved = [...picked.values()];
  if (saved.length > 0) {
    await db
      .insert(exclamationWords)
      .values(saved.map((word) => ({ exclamationId, wordId: word.id, presentationId })))
      .onConflictDoNothing();
  }
  return { exclamationId, words: saved };
}

export async function listExclamationWords(
  db: Db,
  presentationId: string,
): Promise<ExclamationWords[]> {
  const rows = await db
    .select({
      exclamationId: exclamationWords.exclamationId,
      id: words.id,
      text: words.text,
    })
    .from(exclamationWords)
    .innerJoin(words, eq(words.id, exclamationWords.wordId))
    .where(eq(exclamationWords.presentationId, presentationId))
    .orderBy(asc(exclamationWords.exclamationId), sql`${exclamationWords}.rowid`);
  const grouped = new Map<string, Word[]>();
  for (const { exclamationId, id, text } of rows) {
    const list = grouped.get(exclamationId) ?? [];
    list.push({ id, text });
    grouped.set(exclamationId, list);
  }
  return [...grouped].map(([exclamationId, list]) => ({ exclamationId, words: list }));
}
