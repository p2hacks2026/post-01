import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { createDb } from "./index";
import { insertExclamation, newExclamationId } from "./exclamations";
import { exclamations } from "./schema";

test("保存したとき位置を2つの列に分け送信時刻をミリ秒で1行に書く", async () => {
  const db = createDb(env.DB);
  const id = newExclamationId();

  await insertExclamation(db, "presentation-1", {
    id,
    slideNumber: 2,
    position: { x: 0.25, y: 0.75 },
    kind: "wa",
    text: "すごい",
    username: null,
    sentAt: 1_765_000_000_123,
  });

  const rows = await db.select().from(exclamations).where(eq(exclamations.id, id));
  expect(rows).toEqual([
    {
      id,
      presentationId: "presentation-1",
      slideNumber: 2,
      positionX: 0.25,
      positionY: 0.75,
      kind: "wa",
      text: "すごい",
      username: null,
      sentAt: new Date(1_765_000_000_123),
    },
  ]);
});
