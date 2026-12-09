import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { asc, eq, sql } from "drizzle-orm";
import { expect, test } from "vitest";
import { createDb } from "./index";
import { createPresentation } from "./presentations";
import { exclamations, presentations } from "./schema";

const ADDED_MIGRATION = "add_pdf_columns_scripts_and_exclamations";

test("行がある presentations にマイグレーションを適用したとき既存の行の台本が空になりファイル名とページ数が NULL になる", async () => {
  const added = env.TEST_MIGRATIONS.findIndex(({ name }) => name.includes(ADDED_MIGRATION));
  expect(added).toBeGreaterThan(0);
  await env.DB.batch([
    env.DB.prepare("DROP TABLE exclamations"),
    env.DB.prepare("DROP TABLE presentations"),
    env.DB.prepare("DROP TABLE d1_migrations"),
  ]);
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, added));
  await env.DB.prepare(
    "INSERT INTO presentations (id, join_code, presenter_token_hash, created_at) VALUES (?, ?, ?, ?)",
  )
    .bind("existing", "EX1ST1", "hash", 1)
    .run();

  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

  const rows = await createDb(env.DB)
    .select()
    .from(presentations)
    .where(eq(presentations.id, "existing"));
  expect(rows).toEqual([
    {
      id: "existing",
      joinCode: "EX1ST1",
      presenterTokenHash: "hash",
      createdAt: new Date(1),
      pdfFilename: null,
      pageCount: null,
      scripts: {},
    },
  ]);
});

test("ファイル名とページ数と台本を渡さずに発表を作ったとき台本が空でファイル名とページ数が NULL の行ができる", async () => {
  const db = createDb(env.DB);
  const created = await createPresentation(db);

  const rows = await db
    .select({
      pdfFilename: presentations.pdfFilename,
      pageCount: presentations.pageCount,
      scripts: presentations.scripts,
    })
    .from(presentations)
    .where(eq(presentations.id, created.id));
  expect(rows).toEqual([{ pdfFilename: null, pageCount: null, scripts: {} }]);
});

test("スライド1枚の台本を1文の UPDATE で書いたときほかのスライドの台本が残る", async () => {
  const db = createDb(env.DB);
  const { id } = await createPresentation(db);
  await db
    .update(presentations)
    .set({ pdfFilename: "slides.pdf", pageCount: 3, scripts: { "1": "1枚目" } })
    .where(eq(presentations.id, id));

  await db
    .update(presentations)
    .set({ scripts: sql`json_set(${presentations.scripts}, '$."3"', ${"3枚目\n改行"})` })
    .where(eq(presentations.id, id));

  const rows = await db.select().from(presentations).where(eq(presentations.id, id));
  expect(rows[0]).toMatchObject({
    pdfFilename: "slides.pdf",
    pageCount: 3,
    scripts: { "1": "1枚目", "3": "3枚目\n改行" },
  });
});

test("「！」を保存したとき発表ごとに送信時刻の古い順で読める", async () => {
  const db = createDb(env.DB);
  const { id } = await createPresentation(db);
  const other = await createPresentation(db);
  const base = { slideNumber: 2, positionX: 0.25, positionY: 1, kind: "wa" };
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
