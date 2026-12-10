import { and, asc, count, desc, eq, inArray, or, sql } from "drizzle-orm";
import type { ExclamationWords, Word } from "@shared/exclamation";
import type { Db } from "./index";
import { randomToken } from "./presentations";
import { exclamationWords, words } from "./schema";

// 足した順。1回の INSERT で足した言葉は created_at が同じになるので、rowid で並べる
const addedOrder = sql`${words}.rowid`;

// 「！」に付ける言葉。既出の言葉は ID で、新しい言葉は表記で指す
export type WordChoice = { id: string } | { text: string };

// 発表で出た言葉のうち、その言葉を含むコメントの件数が多い順に limit 個までを選び、足した順に並べて返す。
// 件数が同じ言葉は、新しく足した言葉を先に選ぶ。
// 新しい順に並べて AI に渡すと、「かわいいおじ」を「かわいい」と「おじ」に分けて別々の言葉に当てた
export async function listFrequentWords(
  db: Db,
  presentationId: string,
  limit: number,
): Promise<Word[]> {
  const rows = await db
    .select({ id: words.id, text: words.text, added: sql<number>`${addedOrder}` })
    .from(words)
    .leftJoin(exclamationWords, eq(exclamationWords.wordId, words.id))
    .where(eq(words.presentationId, presentationId))
    .groupBy(words.id)
    .orderBy(desc(count(exclamationWords.exclamationId)), desc(addedOrder))
    .limit(limit);
  return rows.toSorted((x, y) => x.added - y.added).map(({ id, text }) => ({ id, text }));
}

// 新しい言葉を足してから、「！」と言葉の対応を保存する。
// 同じ表記の言葉が先に保存されていたら、その言葉を使う。発表にない ID は使わない
export async function saveExclamationWords(
  db: Db,
  presentationId: string,
  exclamationId: string,
  choices: readonly WordChoice[],
): Promise<ExclamationWords> {
  const ids = choices.flatMap((choice) => ("id" in choice ? [choice.id] : []));
  const texts = choices.flatMap((choice) => ("text" in choice ? [choice.text] : []));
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
  // 選んだ順に並べ、同じ言葉は1つにする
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

// 言葉を取り出し終えた「！」ごとに、取り出した言葉を返す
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
    .orderBy(asc(exclamationWords.exclamationId), addedOrder);
  const grouped = new Map<string, Word[]>();
  for (const { exclamationId, id, text } of rows) {
    const list = grouped.get(exclamationId) ?? [];
    list.push({ id, text });
    grouped.set(exclamationId, list);
  }
  return [...grouped].map(([exclamationId, list]) => ({ exclamationId, words: list }));
}
