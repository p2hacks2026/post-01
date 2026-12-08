import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { createDb } from "./index";
import { presentations } from "./schema";

test("発表を保存したとき同じ発表を読み出せる", async () => {
  const db = createDb(env.DB);
  const createdAt = new Date("2026-01-01T00:00:00.000Z");
  await db.insert(presentations).values({ id: "test", createdAt });

  const rows = await db.select().from(presentations).where(eq(presentations.id, "test"));
  expect(rows).toEqual([{ id: "test", createdAt }]);
});

test("同じ id の発表を保存したとき失敗する", async () => {
  const db = createDb(env.DB);
  const values = { id: "duplicate", createdAt: new Date() };
  await db.insert(presentations).values(values);

  await expect(db.insert(presentations).values(values)).rejects.toThrow();
});

test("id が NULL の発表を保存したとき失敗する", async () => {
  const insert = env.DB.prepare("INSERT INTO presentations (id, created_at) VALUES (NULL, 0)");

  await expect(insert.run()).rejects.toThrow("NOT NULL constraint failed");
});
