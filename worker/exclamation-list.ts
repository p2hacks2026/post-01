import type { ExclamationList } from "@shared/exclamation";
import { createDb } from "./db";
import { listExclamations } from "./db/exclamations";

export async function exclamationList(env: Env, presentationId: string): Promise<ExclamationList> {
  const [exclamations, { startedAt, timerStartedAt }] = await Promise.all([
    listExclamations(createDb(env.DB), presentationId),
    env.PRESENTATION.getByName(presentationId).getProgress(),
  ]);
  // 経過時間を始めていないときと0:00に戻したあとは、発表中になった時刻を起点にする
  return { exclamations, timeOrigin: timerStartedAt ?? startedAt };
}
