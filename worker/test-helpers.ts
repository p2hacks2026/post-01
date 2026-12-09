import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import type { Db } from "./db";
import { createPresentation, newPresentationId } from "./db/presentations";
import type { Progress } from "./durable-objects/presentation";

export function createTestPresentation(db: Db, { pageCount = 3 } = {}) {
  return createPresentation(db, { id: newPresentationId(), pdfFilename: "slides.pdf", pageCount });
}

export function saveTestProgress(id: string, value: Partial<Progress>) {
  return runInDurableObject(env.PRESENTATION.getByName(id), (_, state) => {
    state.storage.sql.exec("INSERT INTO progress (id, value) VALUES (1, ?)", JSON.stringify(value));
  });
}
