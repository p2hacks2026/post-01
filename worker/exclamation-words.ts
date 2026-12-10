import type { ExclamationWords } from "@shared/exclamation";
import { createDb } from "./db";
import { listFrequentWords, saveExclamationWords } from "./db/words";
import { type Comment, extractWords } from "./word-extraction";

export const MAX_KNOWN_WORDS = 100;

// 戻り値は comments と同じ順に並ぶ
export async function addExclamationWords(
  env: Env,
  presentationId: string,
  comments: readonly Comment[],
): Promise<ExclamationWords[]> {
  const db = createDb(env.DB);
  const known = await listFrequentWords(db, presentationId, MAX_KNOWN_WORDS);
  const choices = await extractWords(env.AI, comments, known);
  const saved: ExclamationWords[] = [];
  // 同じ呼び出しで足した新しい言葉を後ろのコメントが表記で指すので、順に保存する
  for (const [i, comment] of comments.entries()) {
    saved.push(
      await saveExclamationWords(db, presentationId, comment.exclamationId, choices[i] ?? []),
    );
  }
  return saved;
}
