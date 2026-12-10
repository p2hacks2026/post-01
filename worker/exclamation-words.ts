import type { Exclamation } from "@shared/exclamation";
import { createDb } from "./db";
import { listWords, saveExclamationWords } from "./db/words";
import { extractWords } from "./word-extraction";

// 文章付きの「！」から言葉を取り出して保存し、発表者ツール画面に配る。
// 「！」を配ったあとに、応答を待たせずに行う
export async function addExclamationWords(
  env: Env,
  presentationId: string,
  exclamation: Exclamation & { text: string },
): Promise<void> {
  const db = createDb(env.DB);
  const known = await listWords(db, presentationId);
  const choices = await extractWords(env.AI, exclamation.text, known);
  const saved = await saveExclamationWords(db, presentationId, exclamation.id, choices);
  await env.PRESENTATION.getByName(presentationId).broadcast(
    { type: "exclamation_words_added", ...saved },
    ["presenter"],
  );
}
