import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { asc, eq, sql } from "drizzle-orm";
import { expect, test } from "vitest";
import { createDb } from "./index";
import { exclamations, presentations } from "./schema";
import { createTestPresentation } from "../test-helpers";

const REQUIRED_MIGRATION = "require_pdf_filename_and_page_count";

test("ファイル名とページ数が NULL の行がある presentations にマイグレーションを適用したとき NULL の行を引き継がず値のある行と「！」を残す", async () => {
  const required = env.TEST_MIGRATIONS.findIndex(({ name }) => name.includes(REQUIRED_MIGRATION));
  expect(required).toBeGreaterThan(0);
  await env.DB.batch([
    env.DB.prepare("DROP TABLE exclamations"),
    env.DB.prepare("DROP TABLE presentations"),
    env.DB.prepare("DROP TABLE d1_migrations"),
  ]);
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, required));
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO presentations (id, join_code, presenter_token_hash, created_at) VALUES ('without', 'W1TH0T', 'hash-without', 1)",
    ),
    env.DB.prepare(
      "INSERT INTO presentations (id, join_code, presenter_token_hash, created_at, pdf_filename, page_count, scripts) VALUES ('with', 'W1TH11', 'hash-with', 2, 'slides.pdf', 3, '{\"1\":\"1枚目\"}')",
    ),
    env.DB.prepare(
      "INSERT INTO exclamations (id, presentation_id, slide_number, position_x, position_y, kind, sent_at) VALUES ('kept', 'with', 1, 0.5, 0.5, 'wa', 3)",
    ),
  ]);

  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

  const db = createDb(env.DB);
  expect(await db.select().from(presentations)).toEqual([
    {
      id: "with",
      joinCode: "W1TH11",
      presenterTokenHash: "hash-with",
      createdAt: new Date(2),
      presentationName: "slides.pdf",
      presenterName: "",
      pageCount: 3,
      scripts: { "1": "1枚目" },
      slidesCompletedAt: null,
      slidesVersion: expect.stringMatching(/^[0-9a-f]{32}$/),
      pendingSlidesVersion: null,
      pendingPageCount: null,
    },
  ]);
  expect(await db.$count(exclamations)).toBe(1);
});

test("バージョンの列を足すマイグレーションを行がある presentations に適用したとき、行を残して行ごとに別のバージョンを入れる", async () => {
  const added = env.TEST_MIGRATIONS.findIndex(({ name }) => name.includes("add_slides_version"));
  expect(added).toBeGreaterThan(0);
  await env.DB.batch([
    env.DB.prepare("DROP TABLE exclamations"),
    env.DB.prepare("DROP TABLE presentations"),
    env.DB.prepare("DROP TABLE d1_migrations"),
  ]);
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, added));
  await env.DB.batch(
    ["A", "B"].map((name) =>
      env.DB.prepare(
        `INSERT INTO presentations (id, join_code, presenter_token_hash, created_at, presentation_name, presenter_name, page_count, scripts, slides_completed_at) VALUES ('${name}', 'R0W00${name}', 'hash-${name}', 1, '発表', '名前', 2, '{"1":"1枚目"}', 5)`,
      ),
    ),
  );

  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

  const rows = await createDb(env.DB).select().from(presentations).orderBy(asc(presentations.id));
  expect(rows).toEqual(
    ["A", "B"].map((name) => ({
      id: name,
      joinCode: `R0W00${name}`,
      presenterTokenHash: `hash-${name}`,
      createdAt: new Date(1),
      presentationName: "発表",
      presenterName: "名前",
      pageCount: 2,
      scripts: { "1": "1枚目" },
      slidesCompletedAt: new Date(5),
      slidesVersion: expect.stringMatching(/^[0-9a-f]{32}$/),
      pendingSlidesVersion: null,
      pendingPageCount: null,
    })),
  );
  expect(rows[0]?.slidesVersion).not.toBe(rows[1]?.slidesVersion);
});

test("発表名とページ数を入れずに行を挿入したとき失敗する", async () => {
  const insert = env.DB.prepare(
    "INSERT INTO presentations (id, join_code, presenter_token_hash, created_at) VALUES ('old', '0LDW0R', 'hash-old', 1)",
  );

  await expect(insert.run()).rejects.toThrow(
    "NOT NULL constraint failed: presentations.presentation_name",
  );
});

test("台本を渡さずに発表を作ったとき台本が空の行ができる", async () => {
  const db = createDb(env.DB);
  const created = await createTestPresentation(db);

  const rows = await db
    .select({ scripts: presentations.scripts })
    .from(presentations)
    .where(eq(presentations.id, created.id));
  expect(rows).toEqual([{ scripts: {} }]);
});

test("スライド1枚の台本を1文の UPDATE で書いたときほかのスライドの台本が残る", async () => {
  const db = createDb(env.DB);
  const { id } = await createTestPresentation(db);
  await db
    .update(presentations)
    .set({ presentationName: "slides", pageCount: 3, scripts: { "1": "1枚目" } })
    .where(eq(presentations.id, id));

  await db
    .update(presentations)
    .set({ scripts: sql`json_set(${presentations.scripts}, '$."3"', ${"3枚目\n改行"})` })
    .where(eq(presentations.id, id));

  const rows = await db.select().from(presentations).where(eq(presentations.id, id));
  expect(rows[0]).toMatchObject({
    presentationName: "slides",
    pageCount: 3,
    scripts: { "1": "1枚目", "3": "3枚目\n改行" },
  });
});

test("「！」を保存したとき発表ごとに送信時刻の古い順で読める", async () => {
  const db = createDb(env.DB);
  const { id } = await createTestPresentation(db);
  const other = await createTestPresentation(db);
  const base = { slideNumber: 2, positionX: 0.25, positionY: 1, kind: "wa" as const };
  await db.insert(exclamations).values([
    {
      ...base,
      id: "later",
      presentationId: id,
      text: "文章",
      username: "名前",
      sentAt: new Date(2000),
    },
    { ...base, id: "earlier", presentationId: id, sentAt: new Date(1000) },
    { ...base, id: "other", presentationId: other.id, sentAt: new Date(1500) },
  ]);

  const rows = await db
    .select()
    .from(exclamations)
    .where(eq(exclamations.presentationId, id))
    .orderBy(asc(exclamations.sentAt));

  expect(rows).toEqual([
    {
      ...base,
      id: "earlier",
      presentationId: id,
      text: null,
      username: null,
      sentAt: new Date(1000),
    },
    {
      ...base,
      id: "later",
      presentationId: id,
      text: "文章",
      username: "名前",
      sentAt: new Date(2000),
    },
  ]);
});
