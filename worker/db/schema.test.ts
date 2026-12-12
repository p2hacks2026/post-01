import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { asc, eq, sql } from "drizzle-orm";
import { expect, test } from "vitest";
import { createDb } from "./index";
import { exclamations, presentations } from "./schema";
import { createTestPresentation } from "../test-helpers";
import { listExclamationWords, listFrequentWords } from "./words";

const REQUIRED_MIGRATION = "require_pdf_filename_and_page_count";

// 途中までのマイグレーションを当て直すために、すべての表を消す
async function dropAllTables() {
  await env.DB.batch(
    [
      "exclamation_reactions",
      "exclamation_words",
      "words",
      "exclamations",
      "presentations",
      "d1_migrations",
    ].map((table) => env.DB.prepare(`DROP TABLE ${table}`)),
  );
}

test("ファイル名とページ数が NULL の行がある presentations にマイグレーションを適用したとき NULL の行を引き継がず値のある行と「！」を残す", async () => {
  const required = env.TEST_MIGRATIONS.findIndex(({ name }) => name.includes(REQUIRED_MIGRATION));
  expect(required).toBeGreaterThan(0);
  await dropAllTables();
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
  await dropAllTables();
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

test("言葉の表を足すマイグレーションを「！」がある発表に適用したとき、文章付きの「！」ごとに前後の空白を除いた文章を1つの言葉にする", async () => {
  const added = env.TEST_MIGRATIONS.findIndex(({ name }) => name.includes("add_words"));
  expect(added).toBeGreaterThan(0);
  await dropAllTables();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, added));
  const insert = (id: string, presentationId: string, text: string | null, sentAt: number) =>
    env.DB.prepare(
      "INSERT INTO exclamations (id, presentation_id, slide_number, position_x, position_y, kind, text, sent_at) VALUES (?, ?, 1, 0.5, 0.5, 'wa', ?, ?)",
    ).bind(id, presentationId, text, sentAt);
  await env.DB.batch([
    insert("a", "P1", "すごい", 2),
    insert("b", "P1", " すごい ", 1),
    insert("c", "P1", null, 3),
    insert("d", "P1", "草", 4),
    insert("e", "P2", "すごい", 5),
  ]);

  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

  const db = createDb(env.DB);
  const p1 = await listExclamationWords(db, "P1");
  const sugoi = p1.find((item) => item.exclamationId === "a")?.words;
  expect(p1).toEqual([
    { exclamationId: "a", words: [{ id: expect.any(String), text: "すごい" }] },
    { exclamationId: "b", words: sugoi },
    { exclamationId: "d", words: [{ id: expect.any(String), text: "草" }] },
  ]);
  expect((await listFrequentWords(db, "P1", 100)).map((word) => word.text).toSorted()).toEqual([
    "すごい",
    "草",
  ]);
  const p2 = await listExclamationWords(db, "P2");
  expect(p2[0]?.words[0]?.id).not.toBe(sugoi?.[0]?.id);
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

test("位置の列に NULL を許すマイグレーションを「！」がある表に適用したとき、行を位置つきのまま残し、索引も残す", async () => {
  const allowed = env.TEST_MIGRATIONS.findIndex(({ name }) =>
    name.includes("allow_positionless_exclamations"),
  );
  expect(allowed).toBeGreaterThan(0);
  await dropAllTables();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, allowed));
  await env.DB.prepare(
    "INSERT INTO exclamations (id, presentation_id, slide_number, position_x, position_y, kind, text, username, sent_at) VALUES ('kept', 'p', 2, 0.25, 0.75, 'wa', '文章', '名前', 3)",
  ).run();

  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

  expect(await createDb(env.DB).select().from(exclamations)).toEqual([
    {
      id: "kept",
      presentationId: "p",
      slideNumber: 2,
      positionX: 0.25,
      positionY: 0.75,
      kind: "wa",
      text: "文章",
      username: "名前",
      sentAt: new Date(3),
    },
  ]);
  const index = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'exclamations_presentation_id_sent_at_idx'",
  ).all();
  expect(index.results).toHaveLength(1);
});

test("位置の2つの列の片方だけが NULL の「！」は挿入できず、両方 NULL なら挿入できる", async () => {
  const db = createDb(env.DB);
  const base = {
    presentationId: "check",
    slideNumber: 1,
    kind: "wa" as const,
    sentAt: new Date(1),
  };

  await expect(
    db.insert(exclamations).values({ ...base, id: "x-only", positionX: 0.5, positionY: null }),
  ).rejects.toMatchObject({
    cause: {
      message: expect.stringContaining("CHECK constraint failed: exclamations_position_pair"),
    },
  });
  await expect(
    db.insert(exclamations).values({ ...base, id: "y-only", positionX: null, positionY: 0.5 }),
  ).rejects.toMatchObject({
    cause: {
      message: expect.stringContaining("CHECK constraint failed: exclamations_position_pair"),
    },
  });
  await db.insert(exclamations).values({ ...base, id: "none", positionX: null, positionY: null });

  expect(
    await db
      .select({ id: exclamations.id })
      .from(exclamations)
      .where(eq(exclamations.presentationId, "check")),
  ).toEqual([{ id: "none" }]);
});
