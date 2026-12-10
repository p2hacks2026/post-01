import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { createDb } from "./index";
import { presentations } from "./schema";

test("発表を保存したとき同じ発表を読み出せる", async () => {
  const db = createDb(env.DB);
  const values = {
    id: "test",
    joinCode: "TEST11",
    presenterTokenHash: "test-hash",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    presentationName: "slides",
    presenterName: "発表 太郎",
    pageCount: 3,
    scripts: { "1": "1枚目の台本" },
    slidesCompletedAt: new Date("2026-01-01T00:01:00.000Z"),
    slidesVersion: "v1",
    pendingSlidesVersion: "v2",
    pendingPageCount: 4,
  };
  await db.insert(presentations).values(values);

  const rows = await db.select().from(presentations).where(eq(presentations.id, "test"));
  expect(rows).toEqual([values]);
});

test("同じ id の発表を保存したとき失敗する", async () => {
  const db = createDb(env.DB);
  const base = {
    id: "duplicate",
    createdAt: new Date(),
    presentationName: "slides",
    pageCount: 3,
    slidesVersion: "v1",
  };
  await db
    .insert(presentations)
    .values({ ...base, joinCode: "DUP111", presenterTokenHash: "hash-1" });

  await expect(
    db.insert(presentations).values({ ...base, joinCode: "DUP222", presenterTokenHash: "hash-2" }),
  ).rejects.toMatchObject({
    cause: { message: expect.stringContaining("UNIQUE constraint failed: presentations.id") },
  });
});

test("id が NULL の発表を保存したとき失敗する", async () => {
  const insert = env.DB.prepare(
    "INSERT INTO presentations (id, join_code, presenter_token_hash, created_at, presentation_name, page_count, slides_version) VALUES (NULL, 'NULL11', 'hash-null', 0, 'slides', 3, 'v1')",
  );

  await expect(insert.run()).rejects.toThrow("NOT NULL constraint failed: presentations.id");
});
