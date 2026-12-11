import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { createDb } from "./index";
import {
  hasExclamation,
  insertExclamation,
  listExclamations,
  newExclamationId,
} from "./exclamations";
import { newPresentationId } from "./presentations";
import { exclamations } from "./schema";
import { saveTestExclamation } from "../test-helpers";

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

test("一覧を引いたときほかの発表の「！」を除き送信時刻の古い順に保存したときと同じ形で返す", async () => {
  const db = createDb(env.DB);
  const id = newPresentationId();
  const later = await saveTestExclamation(db, id, {
    slideNumber: 2,
    position: { x: 0.25, y: 0.75 },
    kind: "naruhodo",
    text: "なるほど",
    username: "たろう",
    sentAt: 1_765_000_002_000,
  });
  const earlier = await saveTestExclamation(db, id, { sentAt: 1_765_000_001_000 });
  await saveTestExclamation(db, newPresentationId(), { sentAt: 1_765_000_000_000 });

  expect(await listExclamations(db, id)).toEqual([earlier, later]);
});

test("「！」のない発表の一覧を引いたとき空の配列を返す", async () => {
  expect(await listExclamations(createDb(env.DB), newPresentationId())).toEqual([]);
});

test("hasExclamation はその発表の「！」が1件でもあれば true を返し、ほかの発表の「！」は数えない", async () => {
  const db = createDb(env.DB);
  const presentationId = newPresentationId();
  await saveTestExclamation(db, newPresentationId());

  expect(await hasExclamation(db, presentationId)).toBe(false);

  await saveTestExclamation(db, presentationId);

  expect(await hasExclamation(db, presentationId)).toBe(true);
});
