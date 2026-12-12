import type { AudienceExclamationList, ExclamationList } from "@shared/exclamation";
import { createDb } from "./db";
import { listExclamations } from "./db/exclamations";
import { listMyReactions, listReactions } from "./db/reactions";
import { listExclamationWords } from "./db/words";
import { presentationStub } from "./durable-objects/presentation";

export async function exclamationList(env: Env, presentationId: string): Promise<ExclamationList> {
  const db = createDb(env.DB);
  const [exclamations, exclamationWords, reactions, { startedAt, timerStartedAt }] =
    await Promise.all([
      listExclamations(db, presentationId),
      listExclamationWords(db, presentationId),
      listReactions(db, presentationId),
      presentationStub(env, presentationId).getProgress(),
    ]);
  // 経過時間を始めていないときと0:00に戻したあとは、発表中になった時刻を起点にする
  return { exclamations, exclamationWords, reactions, timeOrigin: timerStartedAt ?? startedAt };
}

export async function audienceExclamationList(
  env: Env,
  presentationId: string,
  audienceId: string,
): Promise<AudienceExclamationList> {
  const [list, myReactions] = await Promise.all([
    exclamationList(env, presentationId),
    listMyReactions(createDb(env.DB), presentationId, audienceId),
  ]);
  return { ...list, myReactions };
}
