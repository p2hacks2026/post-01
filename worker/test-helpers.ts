import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import type { Exclamation } from "@shared/exclamation";
import type { Db } from "./db";
import { insertExclamation, newExclamationId } from "./db/exclamations";
import { addReaction, type Reaction } from "./db/reactions";
import {
  completeSlides,
  createPresentation,
  newPresentationId,
  newSlidesVersion,
} from "./db/presentations";
import type { Progress } from "./durable-objects/presentation";
import { commentLabel } from "./word-extraction";

export async function createTestPresentation(
  db: Db,
  { pageCount = 3, slidesCompleted = true } = {},
) {
  const slidesVersion = newSlidesVersion();
  const created = await createPresentation(db, {
    id: newPresentationId(),
    presentationName: "slides",
    pageCount,
    slidesVersion,
  });
  if (slidesCompleted) await completeSlides(db, created.id);
  return { ...created, slidesVersion };
}

export function saveTestProgress(id: string, value: Partial<Progress>) {
  return runInDurableObject(env.PRESENTATION.getByName(id), (_, state) => {
    state.storage.sql.exec("INSERT INTO progress (id, value) VALUES (1, ?)", JSON.stringify(value));
  });
}

export async function saveTestExclamation(
  db: Db,
  presentationId: string,
  value: Partial<Exclamation> = {},
): Promise<Exclamation> {
  const exclamation: Exclamation = {
    id: newExclamationId(),
    slideNumber: 1,
    position: { x: 0.5, y: 0.5 },
    kind: "wa",
    text: null,
    username: null,
    sentAt: Date.now(),
    ...value,
  };
  await insertExclamation(db, presentationId, exclamation);
  return exclamation;
}

export const TEST_AUDIENCE_ID = "a".repeat(22);

export async function saveTestReaction(
  db: Db,
  presentationId: string,
  exclamationId: string,
  value: Partial<Pick<Reaction, "kind" | "audienceId">> = {},
) {
  await addReaction(db, {
    presentationId,
    exclamationId,
    kind: "wa",
    audienceId: TEST_AUDIENCE_ID,
    ...value,
  });
}

export type AiAnswer = { text: string; number: number };

// まとめて渡したコメントの記号の順に、コメントごとの答えを並べる
export function aiAnswers(...answers: AiAnswer[][]) {
  return { comments: answers.map((words, i) => ({ comment: commentLabel(i), words })) };
}

export function aiReply(...answers: AiAnswer[][]) {
  return { choices: [{ message: { content: JSON.stringify(aiAnswers(...answers)) } }] };
}
