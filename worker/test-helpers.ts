import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import type { Db } from "./db";
import { completeSlides, createPresentation, newPresentationId } from "./db/presentations";
import type { Progress } from "./durable-objects/presentation";

export async function createTestPresentation(
  db: Db,
  { pageCount = 3, slidesCompleted = true } = {},
) {
  const created = await createPresentation(db, {
    id: newPresentationId(),
    presentationName: "slides",
    pageCount,
  });
  if (slidesCompleted) await completeSlides(db, created.id);
  return created;
}

export function saveTestProgress(id: string, value: Partial<Progress>) {
  return runInDurableObject(env.PRESENTATION.getByName(id), (_, state) => {
    state.storage.sql.exec("INSERT INTO progress (id, value) VALUES (1, ?)", JSON.stringify(value));
  });
}
