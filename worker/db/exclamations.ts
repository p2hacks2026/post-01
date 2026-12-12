import { and, asc, eq, isNotNull } from "drizzle-orm";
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
    positionX: position?.x ?? null,
    positionY: position?.y ?? null,
    kind,
    text,
    username,
    sentAt: new Date(sentAt),
  });
}

export async function hasExclamation(db: Db, presentationId: string): Promise<boolean> {
  const rows = await db
    .select({ id: exclamations.id })
    .from(exclamations)
    .where(eq(exclamations.presentationId, presentationId))
    .limit(1);
  return rows.length > 0;
}

export async function listExclamations(db: Db, presentationId: string): Promise<Exclamation[]> {
  const rows = await db
    .select()
    .from(exclamations)
    .where(eq(exclamations.presentationId, presentationId))
    .orderBy(asc(exclamations.sentAt));
  return rows.map(({ id, slideNumber, positionX, positionY, kind, text, username, sentAt }) => ({
    id,
    slideNumber,
    position: positionX === null || positionY === null ? null : { x: positionX, y: positionY },
    kind,
    text,
    username,
    sentAt: sentAt.getTime(),
  }));
}

// リアクションを付けられるのは、その発表の文章のある「！」だけ
export async function hasComment(
  db: Db,
  presentationId: string,
  exclamationId: string,
): Promise<boolean> {
  const rows = await db
    .select({ id: exclamations.id })
    .from(exclamations)
    .where(
      and(
        eq(exclamations.presentationId, presentationId),
        eq(exclamations.id, exclamationId),
        isNotNull(exclamations.text),
      ),
    )
    .limit(1);
  return rows.length > 0;
}
