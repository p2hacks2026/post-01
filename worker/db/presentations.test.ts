import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { createDb, type Db } from "./index";
import {
  completeSlides,
  createPresentation,
  findPresentationByJoinCode,
  findPresentationByPresenterToken,
  findPresentationForImportByPresenterToken,
  findPresentationWithNamesByJoinCode,
  findPresentationWithScriptsByPresenterToken,
  finishReplacingPdf,
  newPresentationId,
  startReplacingPdf,
} from "./presentations";
import { presentations } from "./schema";

const TOKEN = /^[A-Za-z0-9_-]{22}$/;
const SLIDES_VERSION = "v1";
const input = () => ({
  id: newPresentationId(),
  presentationName: "slides",
  pageCount: 3,
  slidesVersion: SLIDES_VERSION,
});

async function createCompleted(db: Db, newJoinCode?: () => string) {
  const created = await createPresentation(db, input(), newJoinCode);
  await completeSlides(db, created.id);
  return created;
}

describe("createPresentation", () => {
  test("作ったとき別々の22文字の ID と発表者用の文字列と6文字の参加リンクの文字列を返す", async () => {
    const created = await createPresentation(createDb(env.DB), input());

    expect(created.id).toMatch(TOKEN);
    expect(created.presenterToken).toMatch(TOKEN);
    expect(created.presenterToken).not.toBe(created.id);
    expect(created.joinCode).toMatch(/^[1-9A-NP-Z]{6}$/);
  });

  test("作ったとき発表者用の文字列をそのままでは保存しない", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db);

    const rows = await db.select().from(presentations).where(eq(presentations.id, created.id));
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain(created.presenterToken);
  });

  test("参加リンクの文字列が4回続けて発行済みと重なるとき5回目に作り直した文字列で作る", async () => {
    const db = createDb(env.DB);
    const existing = await createCompleted(db, () => "RETRY1");
    let calls = 0;

    const created = await createCompleted(db, () => (++calls <= 4 ? "RETRY1" : "RETRY2"));

    expect(calls).toBe(5);
    expect(created.joinCode).toBe("RETRY2");
    expect(await findPresentationByJoinCode(db, "RETRY1")).toMatchObject({
      id: existing.id,
      joinCode: "RETRY1",
    });
    expect(await findPresentationByJoinCode(db, "RETRY2")).toMatchObject({
      id: created.id,
      joinCode: "RETRY2",
    });
  });

  test("参加リンクの文字列が5回続けて発行済みと重なるとき6回目を作らずに失敗して発表を増やさない", async () => {
    const db = createDb(env.DB);
    await createCompleted(db, () => "STUCK1");
    const before = await db.$count(presentations);
    let calls = 0;

    await expect(
      createPresentation(db, input(), () => (++calls <= 5 ? "STUCK1" : "STUCK2")),
    ).rejects.toThrow("join code not available");
    expect(calls).toBe(5);
    expect(await db.$count(presentations)).toBe(before);
  });

  test("作る関数が正規化した形でない文字列を返すとき失敗して発表を増やさない", async () => {
    const db = createDb(env.DB);
    const before = await db.$count(presentations);

    await expect(createPresentation(db, input(), () => "abc123")).rejects.toThrow(
      "invalid join code",
    );
    expect(await db.$count(presentations)).toBe(before);
  });
});

describe("findPresentationByJoinCode", () => {
  test("発行した文字列のとき発表を返す", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db);

    expect(await findPresentationByJoinCode(db, created.joinCode)).toEqual({
      id: created.id,
      joinCode: created.joinCode,
      pageCount: 3,
      slidesVersion: SLIDES_VERSION,
    });
  });

  test("発行した文字列を小文字にしてハイフンで区切って渡したとき同じ発表を返す", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db, () => "SMALL1");

    expect(await findPresentationByJoinCode(db, "sma-ll1")).toEqual({
      id: created.id,
      joinCode: "SMALL1",
      pageCount: 3,
      slidesVersion: SLIDES_VERSION,
    });
  });

  test("発行していない文字列のとき undefined を返す", async () => {
    expect(await findPresentationByJoinCode(createDb(env.DB), "N1SS1N")).toBeUndefined();
  });

  test("発表者用の文字列や ID を渡したとき undefined を返す", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db);

    expect(await findPresentationByJoinCode(db, created.presenterToken)).toBeUndefined();
    expect(await findPresentationByJoinCode(db, created.id)).toBeUndefined();
  });
});

describe("findPresentationByPresenterToken", () => {
  test("発行した文字列のとき発表を返す", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db);

    expect(await findPresentationByPresenterToken(db, created.presenterToken)).toEqual({
      id: created.id,
      joinCode: created.joinCode,
      pageCount: 3,
      slidesVersion: SLIDES_VERSION,
    });
  });

  test("発行していない文字列のとき undefined を返す", async () => {
    const db = createDb(env.DB);

    expect(await findPresentationByPresenterToken(db, "A".repeat(22))).toBeUndefined();
  });

  test("参加リンクの文字列や ID を渡したとき undefined を返す", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db);

    expect(await findPresentationByPresenterToken(db, created.joinCode)).toBeUndefined();
    expect(await findPresentationByPresenterToken(db, created.id)).toBeUndefined();
  });
});

describe("findPresentationWithNamesByJoinCode", () => {
  test("発行した文字列を小文字にしてハイフンで区切って渡したとき発表名と発表者名を足した発表を返し、台本は返さない", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db, () => "NAMES1");
    await db
      .update(presentations)
      .set({ presenterName: "名前", scripts: { "2": "2枚目の台本" } })
      .where(eq(presentations.id, created.id));

    expect(await findPresentationWithNamesByJoinCode(db, "nam-es1")).toEqual({
      id: created.id,
      joinCode: "NAMES1",
      pageCount: 3,
      slidesVersion: SLIDES_VERSION,
      presentationName: "slides",
      presenterName: "名前",
    });
  });

  test("発行していない文字列と発表者用の文字列を渡したとき undefined を返す", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db);

    expect(await findPresentationWithNamesByJoinCode(db, "N1SS1N")).toBeUndefined();
    expect(await findPresentationWithNamesByJoinCode(db, created.presenterToken)).toBeUndefined();
  });
});

describe("findPresentationWithScriptsByPresenterToken", () => {
  test("発行した文字列のとき発表名と発表者名と台本を足した発表を返す", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db);
    await db
      .update(presentations)
      .set({ scripts: { "2": "2枚目の台本" } })
      .where(eq(presentations.id, created.id));

    expect(await findPresentationWithScriptsByPresenterToken(db, created.presenterToken)).toEqual({
      id: created.id,
      joinCode: created.joinCode,
      pageCount: 3,
      slidesVersion: SLIDES_VERSION,
      presentationName: "slides",
      presenterName: "",
      scripts: { "2": "2枚目の台本" },
    });
  });

  test("参加リンクの文字列を渡したとき undefined を返す", async () => {
    const db = createDb(env.DB);
    const created = await createCompleted(db);

    expect(await findPresentationWithScriptsByPresenterToken(db, created.joinCode)).toBeUndefined();
  });
});

test("画像がそろう前の発表は、4つの関数のどれでも引けない", async () => {
  const db = createDb(env.DB);
  const created = await createPresentation(db, input());

  expect(await findPresentationByJoinCode(db, created.joinCode)).toBeUndefined();
  expect(await findPresentationWithNamesByJoinCode(db, created.joinCode)).toBeUndefined();
  expect(await findPresentationByPresenterToken(db, created.presenterToken)).toBeUndefined();
  expect(
    await findPresentationWithScriptsByPresenterToken(db, created.presenterToken),
  ).toBeUndefined();
});

describe("findPresentationForImportByPresenterToken", () => {
  test("画像がそろう前の発表を、そろった時刻を null にして返す", async () => {
    const db = createDb(env.DB);
    const created = await createPresentation(db, input());

    expect(await findPresentationForImportByPresenterToken(db, created.presenterToken)).toEqual({
      id: created.id,
      joinCode: created.joinCode,
      pageCount: 3,
      slidesVersion: SLIDES_VERSION,
      slidesCompletedAt: null,
      pendingSlidesVersion: null,
      pendingPageCount: null,
    });
  });

  test("参加リンクの文字列を渡したとき undefined を返す", async () => {
    const db = createDb(env.DB);
    const created = await createPresentation(db, input());

    expect(await findPresentationForImportByPresenterToken(db, created.joinCode)).toBeUndefined();
  });
});

describe("completeSlides", () => {
  test("そろった時刻を書き、2回目に呼んでも最初の時刻を変えない", async () => {
    const db = createDb(env.DB);
    const created = await createPresentation(db, input());

    await completeSlides(db, created.id);
    const first = await findPresentationForImportByPresenterToken(db, created.presenterToken);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await completeSlides(db, created.id);
    const second = await findPresentationForImportByPresenterToken(db, created.presenterToken);

    expect(first?.slidesCompletedAt).toBeInstanceOf(Date);
    expect(second?.slidesCompletedAt).toEqual(first?.slidesCompletedAt);
  });
});

describe("finishReplacingPdf", () => {
  async function replacing(db: Db, scripts: Record<string, string>) {
    const created = await createCompleted(db);
    await db.update(presentations).set({ scripts }).where(eq(presentations.id, created.id));
    await startReplacingPdf(db, created.id, { slidesVersion: "v2", pageCount: 9 });
    return created;
  }

  test("入れ直しているバージョンを渡したとき、バージョンとページ数を移し、新しいページ数を超える番号の台本を消して true を返す", async () => {
    const db = createDb(env.DB);
    const created = await replacing(db, { "1": "1枚目", "9": "9枚目", "10": "10枚目" });

    expect(await finishReplacingPdf(db, created.id, "v2")).toBe(true);

    const rows = await db.select().from(presentations).where(eq(presentations.id, created.id));
    expect(rows[0]).toMatchObject({
      slidesVersion: "v2",
      pageCount: 9,
      scripts: { "1": "1枚目", "9": "9枚目" },
      pendingSlidesVersion: null,
      pendingPageCount: null,
    });
  });

  test("ほかのバージョンを渡したとき何も変えずに false を返す", async () => {
    const db = createDb(env.DB);
    const created = await replacing(db, { "10": "10枚目" });
    const before = await db.select().from(presentations).where(eq(presentations.id, created.id));

    expect(await finishReplacingPdf(db, created.id, "v3")).toBe(false);

    expect(await db.select().from(presentations).where(eq(presentations.id, created.id))).toEqual(
      before,
    );
  });
});
