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
    pdfFilename: "slides.pdf",
    pageCount: 3,
    scripts: { "1": "1枚目の台本" },
  };
  await db.insert(presentations).values(values);

  const rows = await db.select().from(presentations).where(eq(presentations.id, "test"));
  expect(rows).toEqual([values]);
});

test("同じ id の発表を保存したとき失敗する", async () => {
  const db = createDb(env.DB);
  const createdAt = new Date();
  await db
    .insert(presentations)
    .values({ id: "duplicate", joinCode: "DUP111", presenterTokenHash: "hash-1", createdAt });

  await expect(
    db
      .insert(presentations)
      .values({ id: "duplicate", joinCode: "DUP222", presenterTokenHash: "hash-2", createdAt }),
  ).rejects.toThrow();
});

test("id が NULL の発表を保存したとき失敗する", async () => {
  const insert = env.DB.prepare(
    "INSERT INTO presentations (id, join_code, presenter_token_hash, created_at) VALUES (NULL, 'NULL11', 'hash-null', 0)",
  );

  await expect(insert.run()).rejects.toThrow("NOT NULL constraint failed: presentations.id");
});
