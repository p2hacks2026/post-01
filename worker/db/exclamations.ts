import type { Exclamation } from "@shared/exclamation";
import type { Db } from "./index";
import { randomToken } from "./presentations";
import { exclamations } from "./schema";

export function newExclamationId(): string {
  return randomToken();
}

export async function insertExclamation(db: Db, presentationId: string, exclamation: Exclamation) {
  const { id, slideNumber, position, kind, text, username, sentAt } = exclamation;
  await db.insert(exclamations).values({
    id,
    presentationId,
    slideNumber,
    positionX: position.x,
    positionY: position.y,
    kind,
    text,
    username,
    sentAt: new Date(sentAt),
  });
}
