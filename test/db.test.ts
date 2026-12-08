import { env, exports } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { createDb } from "../worker/db";
import { presentations } from "../worker/db/schema";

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

test("D1 と R2 につながるとき /api/health が ok を返す", async () => {
  const res = await exports.default.fetch("http://example.com/api/health");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ d1: "ok", r2: "ok" });
});
