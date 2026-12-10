import type { ExclamationList } from "@shared/exclamation";
import { createDb } from "./db";
import { listExclamations } from "./db/exclamations";
import { listExclamationWords } from "./db/words";
import { presentationStub } from "./durable-objects/presentation";

export async function exclamationList(env: Env, presentationId: string): Promise<ExclamationList> {
  const db = createDb(env.DB);
  const [exclamations, exclamationWords, { startedAt, timerStartedAt }] = await Promise.all([
    listExclamations(db, presentationId),
    listExclamationWords(db, presentationId),
    presentationStub(env, presentationId).getProgress(),
  ]);
  // 経過時間を始めていないときと0:00に戻したあとは、発表中になった時刻を起点にする
  return { exclamations, exclamationWords, timeOrigin: timerStartedAt ?? startedAt };
}
