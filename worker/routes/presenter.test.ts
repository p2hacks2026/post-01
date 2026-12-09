import { listDurableObjectIds } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import { createDb } from "../db";
import { createTestPresentation } from "../test-helpers";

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

test("発表者用の文字列で引いたとき200でその発表の参加リンクの文字列と台本を返す", async () => {
  const { presenterToken, joinCode } = await create();

  const res = await exports.default.fetch(url(presenterToken));

  expect(res.status).toBe(200);
  const body = (await res.json()) as { joinCode: string; slides: object[] };
  expect(body.joinCode).toBe(joinCode);
  expect(body.slides[0]).toHaveProperty("script");
});

test("1枚目の台本を保存したとき204を返す", async () => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/scripts/1", { script: "1行目\n2行目" });
  expect(res.status).toBe(204);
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
