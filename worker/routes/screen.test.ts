import { listDurableObjectIds } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import { createDb } from "../db";
import { createTestPresentation, saveTestProgress } from "../test-helpers";

const url = (joinCode: string, path = "") => `http://example.com/api/screen/${joinCode}${path}`;
const upgrade = { headers: { Upgrade: "websocket" } };
const create = () => createTestPresentation(createDb(env.DB));

async function durableObjectIds() {
  const ids = await listDurableObjectIds(env.PRESENTATION);
  return ids.map((id) => id.toString());
}

test("参加リンクの文字列の形でないとき404で presentation_not_found を返す", async () => {
  const res = await exports.default.fetch(url("ABC12"));

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("発行していない文字列で引いたとき404で presentation_not_found を返す", async () => {
  const res = await exports.default.fetch(url("ABC123"));

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("終了した発表を参加リンクの文字列で引いたとき200で表示用の中身だけを返す", async () => {
  const { id, joinCode, slidesVersion } = await createTestPresentation(createDb(env.DB), {
    pageCount: 2,
  });
  await saveTestProgress(id, { state: "ended", currentSlide: 2, maxShownSlide: 2 });

  const res = await exports.default.fetch(url(joinCode));

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    state: "ended",
    currentSlide: 2,
    slides: [
      {
        thumbnailUrl: `/api/slide-images/${joinCode}/${slidesVersion}/1/thumbnail.webp`,
        imageUrl: `/api/slide-images/${joinCode}/${slidesVersion}/1/image.webp`,
      },
      {
        thumbnailUrl: `/api/slide-images/${joinCode}/${slidesVersion}/2/thumbnail.webp`,
        imageUrl: `/api/slide-images/${joinCode}/${slidesVersion}/2/image.webp`,
      },
    ],
  });
});

test("発表のない文字列でつなごうとしたとき404を返して Durable Object を作らない", async () => {
  const before = await durableObjectIds();

  const res = await exports.default.fetch(url("ABC123", "/ws"), upgrade);

  expect(res.status).toBe(404);
  expect(await durableObjectIds()).toEqual(before);
});

test("参加リンクの文字列でつないだとき発表の ID を名前にした Durable Object につながる", async () => {
  const { id, joinCode } = await create();
  const before = await durableObjectIds();

  const res = await exports.default.fetch(url(joinCode, "/ws"), upgrade);
  expect(res.status).toBe(101);
  res.webSocket?.accept();
  res.webSocket?.close(1000);

  const created = (await durableObjectIds()).filter((objectId) => !before.includes(objectId));
  expect(created).toEqual([env.PRESENTATION.idFromName(id).toString()]);
});
