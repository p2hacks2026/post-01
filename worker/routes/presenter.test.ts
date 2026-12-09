import { listDurableObjectIds } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import { eq } from "drizzle-orm";
import type { PresenterPresentation } from "@shared/presentation";
import { createDb } from "../db";
import { presentations } from "../db/schema";
import { createTestPresentation, saveTestProgress } from "../test-helpers";

const url = (token: string, path = "") => `http://example.com/api/presenter/${token}${path}`;
const upgrade = { headers: { Upgrade: "websocket" } };
const create = () => createTestPresentation(createDb(env.DB));

function put(token: string, path: string, body: unknown) {
  return exports.default.fetch(url(token, path), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function scripts(token: string) {
  const res = await exports.default.fetch(url(token));
  const body: PresenterPresentation = await res.json();
  return body.slides.map((slide) => slide.script);
}

async function durableObjectIds() {
  const ids = await listDurableObjectIds(env.PRESENTATION);
  return ids.map((id) => id.toString());
}

test("発行していない文字列で引いたとき404で presentation_not_found を返す", async () => {
  const res = await exports.default.fetch(url("unissuedPresenterToken"));

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("参加リンクの文字列で引いたとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await create();

  const res = await exports.default.fetch(url(joinCode));

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("準備中の発表を発表者用の文字列で引いたとき200でファイル名とスライドごとの画像の URL と台本を返す", async () => {
  const db = createDb(env.DB);
  const { id, presenterToken, joinCode } = await createTestPresentation(db, { pageCount: 2 });
  await db
    .update(presentations)
    .set({ scripts: { "2": "2枚目の台本" } })
    .where(eq(presentations.id, id));

  const res = await exports.default.fetch(url(presenterToken));

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    state: "preparing",
    currentSlide: null,
    joinCode,
    pdfFilename: "slides.pdf",
    slides: [
      {
        thumbnailUrl: `/api/slide-images/${joinCode}/1/thumbnail.webp`,
        imageUrl: `/api/slide-images/${joinCode}/1/image.webp`,
        script: "",
      },
      {
        thumbnailUrl: `/api/slide-images/${joinCode}/2/thumbnail.webp`,
        imageUrl: `/api/slide-images/${joinCode}/2/image.webp`,
        script: "2枚目の台本",
      },
    ],
  });
});

test("発表中の値が保存されている発表を発表者用の文字列で引いたとき200でその状態と現在のスライドを返す", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, { state: "presenting", currentSlide: 2, maxShownSlide: 3 });

  const res = await exports.default.fetch(url(presenterToken));

  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ state: "presenting", currentSlide: 2 });
});

test("準備中の発表に台本を保存したとき204を返し発表を引くと改行を残した台本が返る", async () => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/scripts/1", { script: "1行目\n2行目" });

  expect(res.status).toBe(204);
  expect(await scripts(presenterToken)).toEqual(["1行目\n2行目", "", ""]);
});

test("別々のスライドに台本を保存してから1枚目を保存し直したとき1枚目だけが新しい台本に替わる", async () => {
  const { presenterToken } = await create();
  await put(presenterToken, "/scripts/1", { script: "1枚目" });
  await put(presenterToken, "/scripts/3", { script: "3枚目" });

  await put(presenterToken, "/scripts/1", { script: "1枚目を直した" });

  expect(await scripts(presenterToken)).toEqual(["1枚目を直した", "", "3枚目"]);
});

test("別々のスライドの台本を同時に保存したときどちらの台本も残る", async () => {
  const { presenterToken } = await create();

  await Promise.all([
    put(presenterToken, "/scripts/1", { script: "1枚目" }),
    put(presenterToken, "/scripts/2", { script: "2枚目" }),
  ]);

  expect(await scripts(presenterToken)).toEqual(["1枚目", "2枚目", ""]);
});

test("JSON の形をした台本を保存したとき文字列のまま返る", async () => {
  const { presenterToken } = await create();

  await put(presenterToken, "/scripts/1", { script: '{"a":1}' });
  await put(presenterToken, "/scripts/2", { script: '"引用"' });

  expect(await scripts(presenterToken)).toEqual(['{"a":1}', '"引用"', ""]);
});

test("空の台本を保存したときそのスライドの台本が空になる", async () => {
  const { presenterToken } = await create();
  await put(presenterToken, "/scripts/1", { script: "1枚目" });

  const res = await put(presenterToken, "/scripts/1", { script: "" });

  expect(res.status).toBe(204);
  expect(await scripts(presenterToken)).toEqual(["", "", ""]);
});

test.each([
  ["発表中", "presenting"],
  ["終了", "ended"],
] as const)(
  "%sの発表に台本を保存したとき409で invalid_state を返し台本を変えない",
  async (_, state) => {
    const { id, presenterToken } = await create();
    await put(presenterToken, "/scripts/1", { script: "前の台本" });
    await saveTestProgress(id, { state, currentSlide: 1, maxShownSlide: 1 });

    const res = await put(presenterToken, "/scripts/1", { script: "新しい台本" });

    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "invalid_state" });
    expect(await scripts(presenterToken)).toEqual(["前の台本", "", ""]);
  },
);

test("ページ数を超えるスライド番号に台本を保存したとき404で slide_not_found を返し何も書かない", async () => {
  const { id, presenterToken } = await create();

  const res = await put(presenterToken, "/scripts/4", { script: "4枚目" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "slide_not_found" });
  const rows = await createDb(env.DB)
    .select({ scripts: presentations.scripts })
    .from(presentations)
    .where(eq(presentations.id, id));
  expect(rows).toEqual([{ scripts: {} }]);
});

test("参加リンクの文字列で台本を保存したとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await create();

  const res = await put(joinCode, "/scripts/1", { script: "1枚目" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("スライド番号が0のとき404で slide_not_found を返す", async () => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/scripts/0", { script: "" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "slide_not_found" });
});

test("台本が文字列でないとき400で invalid_input を返す", async () => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/scripts/1", { script: 1 });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("スライド番号が整数でないとき400で invalid_input を返す", async () => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/current-slide", { slideNumber: 1.5 });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("発表中の発表で最後のスライドに切り替えたとき200で現在のスライドを返して保存する", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, { state: "presenting", currentSlide: 1, maxShownSlide: 1 });

  const res = await put(presenterToken, "/current-slide", { slideNumber: 3 });

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ currentSlide: 3 });
  expect((await env.PRESENTATION.getByName(id).getProgress()).currentSlide).toBe(3);
});

test("スライドの枚数を超える番号に切り替えたとき404で slide_not_found を返す", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, { state: "presenting", currentSlide: 1, maxShownSlide: 1 });

  const res = await put(presenterToken, "/current-slide", { slideNumber: 4 });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "slide_not_found" });
});

test("準備中の発表でスライドを切り替えたとき409で invalid_state を返す", async () => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/current-slide", { slideNumber: 1 });

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
});

test("スライド番号が0のとき切り替えずに400で invalid_input を返す", async () => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/current-slide", { slideNumber: 0 });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("参加リンクの文字列でスライドを切り替えたとき404で presentation_not_found を返す", async () => {
  const { id, joinCode } = await create();
  await saveTestProgress(id, { state: "presenting", currentSlide: 1, maxShownSlide: 1 });

  const res = await put(joinCode, "/current-slide", { slideNumber: 2 });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
  expect((await env.PRESENTATION.getByName(id).getProgress()).currentSlide).toBe(1);
});

test("WebP でない画像を送ったとき415で unsupported_file_type を返す", async () => {
  const { presenterToken } = await create();
  const body = new FormData();
  body.set("thumbnail", new File(["a"], "1.webp", { type: "image/webp" }));
  body.set("image", new File(["a"], "1.png", { type: "image/png" }));

  const res = await exports.default.fetch(url(presenterToken, "/slides/1/images"), {
    method: "PUT",
    body,
  });

  expect(res.status).toBe(415);
  expect(await res.json()).toEqual({ error: "unsupported_file_type" });
});

test.each(["/start", "/end"])(
  "参加リンクの文字列で %s を呼んだとき404で presentation_not_found を返して Durable Object を作らない",
  async (path) => {
    const { joinCode } = await create();
    const before = await durableObjectIds();

    const res = await exports.default.fetch(url(joinCode, path), { method: "POST" });

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "presentation_not_found" });
    expect(await durableObjectIds()).toEqual(before);
  },
);

test("準備中の発表を開始したとき200で発表中と1枚目を返す", async () => {
  const { presenterToken } = await create();

  const res = await exports.default.fetch(url(presenterToken, "/start"), { method: "POST" });

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ state: "presenting", currentSlide: 1 });
});

test("開始した発表をもう一度開始したとき409で invalid_state を返す", async () => {
  const { presenterToken } = await create();
  await exports.default.fetch(url(presenterToken, "/start"), { method: "POST" });

  const res = await exports.default.fetch(url(presenterToken, "/start"), { method: "POST" });

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
});

test("発表中の発表を終了したとき200で終了と最後に出していたスライドを返す", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, { state: "presenting", currentSlide: 3, maxShownSlide: 3 });

  const res = await exports.default.fetch(url(presenterToken, "/end"), { method: "POST" });

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ state: "ended", currentSlide: 3 });
});

test("準備中の発表を終了したとき409で invalid_state を返す", async () => {
  const { presenterToken } = await create();

  const res = await exports.default.fetch(url(presenterToken, "/end"), { method: "POST" });

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
});

test("参加リンクの文字列でつなごうとしたとき404を返して Durable Object を作らない", async () => {
  const { joinCode } = await create();
  const before = await durableObjectIds();

  const res = await exports.default.fetch(url(joinCode, "/ws"), upgrade);

  expect(res.status).toBe(404);
  expect(await durableObjectIds()).toEqual(before);
});

test("発表者用の文字列でつないだとき発表の ID を名前にした Durable Object につながる", async () => {
  const { id, presenterToken } = await create();
  const before = await durableObjectIds();

  const res = await exports.default.fetch(url(presenterToken, "/ws"), upgrade);
  expect(res.status).toBe(101);
  res.webSocket?.accept();
  res.webSocket?.close(1000);

  const created = (await durableObjectIds()).filter((objectId) => !before.includes(objectId));
  expect(created).toEqual([env.PRESENTATION.idFromName(id).toString()]);
});

test("参加リンクの文字列で経過時間を取ったとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await create();

  const res = await exports.default.fetch(url(joinCode, "/timer"));

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("発表者用の文字列で経過時間を取ったとき200で止まっている状態を返す", async () => {
  const { presenterToken } = await create();

  const res = await exports.default.fetch(url(presenterToken, "/timer"));

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ timerStartedAt: null });
});

test("参加リンクの文字列で経過時間を始めたとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await create();

  const res = await exports.default.fetch(url(joinCode, "/timer/start"), { method: "POST" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("発表者用の文字列で経過時間を始めたとき200で始めた時刻を返す", async () => {
  const { presenterToken } = await create();

  const res = await exports.default.fetch(url(presenterToken, "/timer/start"), { method: "POST" });

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ timerStartedAt: expect.any(Number) });
});

test("参加リンクの文字列で経過時間を0:00に戻したとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await create();

  const res = await exports.default.fetch(url(joinCode, "/timer/reset"), { method: "POST" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("発表者用の文字列で経過時間を0:00に戻したとき200で止まっている状態を返す", async () => {
  const { presenterToken } = await create();

  const res = await exports.default.fetch(url(presenterToken, "/timer/reset"), { method: "POST" });

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ timerStartedAt: null });
});
