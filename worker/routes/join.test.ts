import { listDurableObjectIds } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import type { ServerMessage } from "@shared/messages";
import { createDb } from "../db";
import { createTestPresentation, saveTestProgress } from "../test-helpers";

const url = (joinCode: string, path = "") => `http://example.com/api/join/${joinCode}${path}`;
const upgrade = { headers: { Upgrade: "websocket" } };
const create = () => createTestPresentation(createDb(env.DB));

function send(joinCode: string, body: unknown) {
  return exports.default.fetch(url(joinCode, "/exclamations"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function durableObjectIds() {
  const ids = await listDurableObjectIds(env.PRESENTATION);
  return ids.map((id) => id.toString());
}

test("参加リンクの文字列の形でないとき404で presentation_not_found を返す", async () => {
  const res = await exports.default.fetch(url("ABC12O"));

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("発行していない文字列で引いたとき404で presentation_not_found を返す", async () => {
  const res = await exports.default.fetch(url("ABC123"));

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("準備中の発表をハイフンで区切った小文字の文字列で引いたとき200で保存した形の文字列の URL を入れた聴取者用の中身だけを返す", async () => {
  const { joinCode } = await createTestPresentation(createDb(env.DB), { pageCount: 1 });
  const lower = joinCode.toLowerCase();

  const res = await exports.default.fetch(url(`${lower.slice(0, 3)}-${lower.slice(3)}`));

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    state: "preparing",
    currentSlide: null,
    slides: [
      {
        thumbnailUrl: `/api/slide-images/${joinCode}/1/thumbnail.webp`,
        imageUrl: `/api/slide-images/${joinCode}/1/image.webp`,
      },
    ],
    maxShownSlide: 0,
  });
});

test("発表中の値が保存されている発表を引いたとき200で出した中で最大のスライド番号を返す", async () => {
  const { id, joinCode } = await create();
  await saveTestProgress(id, { state: "presenting", currentSlide: 2, maxShownSlide: 3 });

  const res = await exports.default.fetch(url(joinCode));

  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({
    state: "presenting",
    currentSlide: 2,
    maxShownSlide: 3,
  });
});

test("位置が1を超える「！」を送ったとき400で invalid_input を返す", async () => {
  const { joinCode } = await create();

  const res = await send(joinCode, { slideNumber: 1, position: { x: 1.1, y: 0 }, kind: "wa" });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("文章とユーザーネームのない「！」を送ったとき201でどちらも null の「！」を返す", async () => {
  const { joinCode } = await create();

  const res = await send(joinCode, { slideNumber: 1, position: { x: 0, y: 1 }, kind: "wa" });

  expect(res.status).toBe(201);
  expect(await res.json()).toMatchObject({
    slideNumber: 1,
    kind: "wa",
    text: null,
    username: null,
  });
});

test("空白だけの文章と空のユーザーネームの「！」を送ったとき201でどちらも null の「！」を返す", async () => {
  const { joinCode } = await create();

  const res = await send(joinCode, {
    slideNumber: 1,
    position: { x: 0, y: 1 },
    kind: "wa",
    text: " 　",
    username: "",
  });

  expect(res.status).toBe(201);
  expect(await res.json()).toMatchObject({ text: null, username: null });
});

test("発行していない文字列に「！」を送ったとき404で presentation_not_found を返す", async () => {
  const res = await send("ABC123", { slideNumber: 1, position: { x: 0, y: 1 }, kind: "wa" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("Upgrade ヘッダーがないとき426で upgrade_required を返す", async () => {
  const res = await exports.default.fetch(url("ABC123", "/ws"));

  expect(res.status).toBe(426);
  expect(await res.json()).toEqual({ error: "upgrade_required" });
});

test("Upgrade ヘッダーの値が大文字を含むとき websocket と同じに扱う", async () => {
  const res = await exports.default.fetch(url("ABC123", "/ws"), {
    headers: { Upgrade: "WebSocket" },
  });
  expect(res.status).toBe(404);
});

test("発表のない文字列でつなごうとしたとき404を返して Durable Object を作らない", async () => {
  const before = await durableObjectIds();

  const res = await exports.default.fetch(url("ABC123", "/ws"), upgrade);

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
  expect(await durableObjectIds()).toEqual(before);
});

test("発表者用の文字列でつなごうとしたとき404を返す", async () => {
  const { presenterToken } = await create();

  const res = await exports.default.fetch(url(presenterToken, "/ws"), upgrade);
  expect(res.status).toBe(404);
});

test("参加リンクの文字列でつないだとき発表の ID を名前にした Durable Object から snapshot が届く", async () => {
  const { id, joinCode } = await create();
  const before = await durableObjectIds();

  const res = await exports.default.fetch(url(joinCode.toLowerCase(), "/ws"), upgrade);
  expect(res.status).toBe(101);

  const ws = res.webSocket;
  if (!ws) throw new Error("webSocket not found");
  const message = new Promise<ServerMessage>((resolve) => {
    ws.addEventListener("message", (event) => resolve(JSON.parse(event.data as string)), {
      once: true,
    });
  });
  ws.accept();

  expect(await message).toEqual({ type: "snapshot", state: "preparing", currentSlide: null });
  ws.close(1000);

  const created = (await durableObjectIds()).filter((objectId) => !before.includes(objectId));
  expect(created).toEqual([env.PRESENTATION.idFromName(id).toString()]);
});
