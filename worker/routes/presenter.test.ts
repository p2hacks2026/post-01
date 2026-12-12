import { listDurableObjectIds } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, expect, test, vi } from "vitest";
import { eq } from "drizzle-orm";
import { PDF_MAX_BYTES, SLIDE_IMAGE_MAX_BYTES } from "@shared/limits";
import type { ServerMessage } from "@shared/messages";
import type {
  AudiencePresentation,
  PresenterPresentation,
  ScreenPresentation,
} from "@shared/presentation";
import type { ExclamationList } from "@shared/exclamation";
import type { PresenterTimer } from "@shared/timer";
import { createDb } from "../db";
import { presentations } from "../db/schema";
import { saveExclamationWords } from "../db/words";
import app from "../index";
import {
  createTestPresentation,
  saveTestExclamation,
  saveTestProgress,
  saveTestReaction,
} from "../test-helpers";
import { SLIDE_IMAGES_BODY_MAX_BYTES } from "../validators";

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

afterEach(() => {
  vi.restoreAllMocks();
});

async function scripts(token: string) {
  const res = await exports.default.fetch(url(token));
  const body: PresenterPresentation = await res.json();
  return body.slides.map((slide) => slide.script);
}

async function names(token: string) {
  const res = await exports.default.fetch(url(token));
  const { presentationName, presenterName }: PresenterPresentation = await res.json();
  return { presentationName, presenterName };
}

function post(token: string, path: string) {
  return exports.default.fetch(url(token, path), { method: "POST" });
}

async function timer(token: string): Promise<PresenterTimer> {
  const res = await exports.default.fetch(url(token, "/timer"));
  return res.json();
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

test("準備中の発表を発表者用の文字列で引いたとき200で発表名と発表者名とスライドごとの画像の URL と台本を返す", async () => {
  const db = createDb(env.DB);
  const { id, presenterToken, joinCode, slidesVersion } = await createTestPresentation(db, {
    pageCount: 2,
  });
  await db
    .update(presentations)
    .set({ scripts: { "2": "2枚目の台本" } })
    .where(eq(presentations.id, id));

  const res = await exports.default.fetch(url(presenterToken));

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    state: "preparing",
    currentSlide: null,
    startedAt: null,
    endedAt: null,
    hasExclamations: false,
    joinCode,
    presentationName: "slides",
    presenterName: "",
    slides: [
      {
        thumbnailUrl: `/api/slide-images/${joinCode}/${slidesVersion}/1/thumbnail.webp`,
        imageUrl: `/api/slide-images/${joinCode}/${slidesVersion}/1/image.webp`,
        script: "",
      },
      {
        thumbnailUrl: `/api/slide-images/${joinCode}/${slidesVersion}/2/thumbnail.webp`,
        imageUrl: `/api/slide-images/${joinCode}/${slidesVersion}/2/image.webp`,
        script: "2枚目の台本",
      },
    ],
  });
});

test("「！」が届いた発表を発表者用の文字列で引いたとき hasExclamations が true になり、ほかの発表の「！」は数えない", async () => {
  const db = createDb(env.DB);
  const { id, presenterToken } = await create();
  const other = await create();
  await saveTestExclamation(db, other.id);

  const before: PresenterPresentation = await (
    await exports.default.fetch(url(presenterToken))
  ).json();
  await saveTestExclamation(db, id);
  const after: PresenterPresentation = await (
    await exports.default.fetch(url(presenterToken))
  ).json();

  expect(before.hasExclamations).toBe(false);
  expect(after.hasExclamations).toBe(true);
});

test("発表中の値が保存されている発表を発表者用の文字列で引いたとき200でその状態と現在のスライドを返す", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, { state: "presenting", currentSlide: 2, maxShownSlide: 3 });

  const res = await exports.default.fetch(url(presenterToken));

  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ state: "presenting", currentSlide: 2 });
});

test.each([
  ["発表中", { state: "presenting", currentSlide: 2, maxShownSlide: 3, startedAt: 1 }, 1, null],
  ["終了", { state: "ended", currentSlide: 2, maxShownSlide: 3, startedAt: 1, endedAt: 2 }, 1, 2],
] as const)(
  "%sの発表を発表者用の文字列で引いたとき200で開始と終了の時刻を返す",
  async (_, progress, startedAt, endedAt) => {
    const { id, presenterToken } = await create();
    await saveTestProgress(id, progress);

    const res = await exports.default.fetch(url(presenterToken));

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ startedAt, endedAt });
  },
);

test("発表を開始して終了したあとに発表者用の文字列で引くと開始より後の終了の時刻を返す", async () => {
  const { presenterToken } = await create();
  await exports.default.fetch(url(presenterToken, "/start"), { method: "POST" });
  await exports.default.fetch(url(presenterToken, "/end"), { method: "POST" });

  const res = await exports.default.fetch(url(presenterToken));

  const body: PresenterPresentation = await res.json();
  expect(body.startedAt).toEqual(expect.any(Number));
  expect(body.endedAt).toBeGreaterThanOrEqual(body.startedAt ?? Infinity);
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

test("準備中の発表に発表名と発表者名を保存したとき204を返し発表を引くとその値が返る", async () => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/names", {
    presentationName: "最終発表",
    presenterName: "発表 太郎",
  });

  expect(res.status).toBe(204);
  expect(await names(presenterToken)).toEqual({
    presentationName: "最終発表",
    presenterName: "発表 太郎",
  });
});

test("発表名と発表者名を2回保存したとき後の値になり、空の発表者名で保存すると発表者名が空に戻る", async () => {
  const { presenterToken } = await create();
  await put(presenterToken, "/names", {
    presentationName: "前の発表名",
    presenterName: "前の名前",
  });

  const res = await put(presenterToken, "/names", {
    presentationName: "後の発表名",
    presenterName: "",
  });

  expect(res.status).toBe(204);
  expect(await names(presenterToken)).toEqual({
    presentationName: "後の発表名",
    presenterName: "",
  });
});

test.each([
  ["発表中", "presenting"],
  ["終了", "ended"],
] as const)(
  "%sの発表に発表名と発表者名を保存したとき409で invalid_state を返し値を変えない",
  async (_, state) => {
    const { id, presenterToken } = await create();
    await saveTestProgress(id, { state, currentSlide: 1, maxShownSlide: 1 });

    const res = await put(presenterToken, "/names", {
      presentationName: "新しい発表名",
      presenterName: "名前",
    });

    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "invalid_state" });
    expect(await names(presenterToken)).toEqual({ presentationName: "slides", presenterName: "" });
  },
);

test("参加リンクの文字列で発表名と発表者名を保存したとき404で presentation_not_found を返し値を変えない", async () => {
  const { presenterToken, joinCode } = await create();

  const res = await put(joinCode, "/names", { presentationName: "発表名", presenterName: "名前" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
  expect(await names(presenterToken)).toEqual({ presentationName: "slides", presenterName: "" });
});

test("画像がそろう前の発表に発表名と発表者名を保存したとき404で presentation_not_found を返す", async () => {
  const { presenterToken } = await createTestPresentation(createDb(env.DB), {
    slidesCompleted: false,
  });

  const res = await put(presenterToken, "/names", {
    presentationName: "発表名",
    presenterName: "名前",
  });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("空の発表名を保存したとき400で invalid_input を返し値を変えない", async () => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/names", { presentationName: "", presenterName: "名前" });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
  expect(await names(presenterToken)).toEqual({ presentationName: "slides", presenterName: "" });
});

test.each([
  ["発表者名がない", { presentationName: "発表名" }],
  ["発表名がない", { presenterName: "名前" }],
  ["発表名が文字列でない", { presentationName: 1, presenterName: "名前" }],
])("%sとき400で invalid_input を返す", async (_, body) => {
  const { presenterToken } = await create();

  const res = await put(presenterToken, "/names", body);

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("発表名と発表者名を保存すると、参加リンクで引いた応答には入り、表示用で引いた応答には入らない", async () => {
  const { presenterToken, joinCode } = await create();
  await put(presenterToken, "/names", { presentationName: "発表名", presenterName: "名前" });

  const joinRes = await exports.default.fetch(`http://example.com/api/join/${joinCode}`);
  const screenRes = await exports.default.fetch(`http://example.com/api/screen/${joinCode}`);

  expect(await joinRes.json()).toMatchObject({ presentationName: "発表名", presenterName: "名前" });
  const screenBody = await screenRes.json();
  expect(screenBody).not.toHaveProperty("presentationName");
  expect(screenBody).not.toHaveProperty("presenterName");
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

const RIFF_WEBP = { riff: [0x52, 0x49, 0x46, 0x46], webp: [0x57, 0x45, 0x42, 0x50] };

function webpBytes(size = 16) {
  const bytes = new Uint8Array(size);
  bytes.set(RIFF_WEBP.riff, 0);
  bytes.set(RIFF_WEBP.webp, 8);
  for (let i = 12; i < size; i++) bytes[i] = i % 251;
  return bytes;
}

const webpFile = (bytes = webpBytes(), type = "image/webp") =>
  new File([bytes], "slide.webp", { type });

// 本文の長さが決まった形で送る
async function imagesInit(files: { thumbnail?: File; image?: File }) {
  const form = new FormData();
  if (files.thumbnail) form.set("thumbnail", files.thumbnail);
  if (files.image) form.set("image", files.image);
  const request = new Request("http://example.com", { method: "PUT", body: form });
  const body = await request.arrayBuffer();
  return {
    method: "PUT",
    headers: {
      "Content-Type": request.headers.get("Content-Type") ?? "",
      "Content-Length": String(body.byteLength),
    },
    body,
  };
}

async function putImages(
  token: string,
  slideNumber: number | string,
  files: { thumbnail?: File; image?: File } = { thumbnail: webpFile(), image: webpFile() },
) {
  return exports.default.fetch(
    url(token, `/slides/${slideNumber}/images`),
    await imagesInit(files),
  );
}

const createImporting = (pageCount = 2) =>
  createTestPresentation(createDb(env.DB), { pageCount, slidesCompleted: false });

async function storedKeys(joinCode: string) {
  const listed = await env.BUCKET.list({ prefix: `slides/${joinCode}/` });
  return listed.objects.map((object) => object.key).sort();
}

test("画像がそろう前の発表に2枚を送ったとき204を返し、決まったキーに WebP として保存する", async () => {
  const { presenterToken, joinCode, slidesVersion } = await createImporting();
  const thumbnail = webpBytes(20);
  const image = webpBytes(40);

  const res = await putImages(presenterToken, 2, {
    thumbnail: webpFile(thumbnail),
    image: webpFile(image),
  });

  expect(res.status).toBe(204);
  const savedThumbnail = await env.BUCKET.get(
    `slides/${joinCode}/${slidesVersion}/2/thumbnail.webp`,
  );
  const savedImage = await env.BUCKET.get(`slides/${joinCode}/${slidesVersion}/2/image.webp`);
  expect(savedThumbnail?.httpMetadata?.contentType).toBe("image/webp");
  expect(new Uint8Array((await savedThumbnail?.arrayBuffer()) ?? [])).toEqual(thumbnail);
  expect(savedImage?.httpMetadata?.contentType).toBe("image/webp");
  expect(new Uint8Array((await savedImage?.arrayBuffer()) ?? [])).toEqual(image);
});

test("同じスライドに2回送ったとき後に送った画像で上書きする", async () => {
  const { presenterToken, joinCode, slidesVersion } = await createImporting();
  await putImages(presenterToken, 1, { thumbnail: webpFile(webpBytes(20)), image: webpFile() });

  const res = await putImages(presenterToken, 1, {
    thumbnail: webpFile(webpBytes(30)),
    image: webpFile(),
  });

  expect(res.status).toBe(204);
  const saved = await env.BUCKET.get(`slides/${joinCode}/${slidesVersion}/1/thumbnail.webp`);
  expect(new Uint8Array((await saved?.arrayBuffer()) ?? [])).toEqual(webpBytes(30));
});

test("形式を image/png と名乗る画像を送ったとき415を返して何も保存しない", async () => {
  const { presenterToken, joinCode } = await createImporting();

  const res = await putImages(presenterToken, 1, {
    thumbnail: webpFile(),
    image: webpFile(webpBytes(), "image/png"),
  });

  expect(res.status).toBe(415);
  expect(await res.json()).toEqual({ error: "unsupported_file_type" });
  expect(await storedKeys(joinCode)).toEqual([]);
});

test("image/webp と名乗っても先頭が WebP でない画像を送ったとき415を返して何も保存しない", async () => {
  const { presenterToken, joinCode } = await createImporting();
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

  const res = await putImages(presenterToken, 1, {
    thumbnail: webpFile(png),
    image: webpFile(),
  });

  expect(res.status).toBe(415);
  expect(await res.json()).toEqual({ error: "unsupported_file_type" });
  expect(await storedKeys(joinCode)).toEqual([]);
});

test("上限ちょうどの画像を送ったとき204を返す", async () => {
  const { presenterToken } = await createImporting();

  const res = await putImages(presenterToken, 1, {
    thumbnail: webpFile(webpBytes(SLIDE_IMAGE_MAX_BYTES)),
    image: webpFile(webpBytes(SLIDE_IMAGE_MAX_BYTES)),
  });

  expect(res.status).toBe(204);
});

test("上限を1バイト超えた画像を送ったとき413を返して何も保存しない", async () => {
  const { presenterToken, joinCode } = await createImporting();

  const res = await putImages(presenterToken, 1, {
    thumbnail: webpFile(),
    image: webpFile(webpBytes(SLIDE_IMAGE_MAX_BYTES + 1)),
  });

  expect(res.status).toBe(413);
  expect(await res.json()).toEqual({ error: "file_too_large" });
  expect(await storedKeys(joinCode)).toEqual([]);
});

test("Content-Length が2枚分の上限を超えているとき、本文を読まずに413を返す", async () => {
  const { presenterToken } = await createImporting();
  const init = await imagesInit({ thumbnail: webpFile(), image: webpFile() });

  const res = await app.request(
    `/api/presenter/${presenterToken}/slides/1/images`,
    {
      ...init,
      headers: { ...init.headers, "Content-Length": String(SLIDE_IMAGES_BODY_MAX_BYTES + 1) },
    },
    env,
  );

  expect(res.status).toBe(413);
  expect(await res.json()).toEqual({ error: "file_too_large" });
});

test("表示用の画像がないとき400で invalid_input を返す", async () => {
  const { presenterToken } = await createImporting();

  const res = await putImages(presenterToken, 1, { thumbnail: webpFile() });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("スライド番号がページ数を超えるときと0のとき404で slide_not_found を返す", async () => {
  const { presenterToken } = await createImporting(2);

  for (const slideNumber of [3, 0]) {
    const res = await putImages(presenterToken, slideNumber);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "slide_not_found" });
  }
});

test("画像がそろったあとで PDF を入れ直していない発表に送ったとき409で invalid_state を返して保存しない", async () => {
  const { presenterToken, joinCode } = await create();

  const res = await putImages(presenterToken, 1);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await storedKeys(joinCode)).toEqual([]);
});

test("参加リンクの文字列で画像を送ったとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await createImporting();

  const res = await putImages(joinCode, 1);

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("R2 への保存に失敗したとき500で internal_error を返す", async () => {
  const { presenterToken } = await createImporting();
  const brokenBucket = {
    put() {
      return Promise.reject(new Error("R2 unavailable"));
    },
  } as unknown as R2Bucket;
  vi.spyOn(console, "error").mockImplementation(() => {});

  const res = await app.request(
    `/api/presenter/${presenterToken}/slides/1/images`,
    await imagesInit({ thumbnail: webpFile(), image: webpFile() }),
    { ...env, BUCKET: brokenBucket },
  );

  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: "internal_error" });
});

test("全ページの画像を送ってから完了を送ると204を返し、3種類の URL で発表を引けるようになる", async () => {
  const { presenterToken, joinCode } = await createImporting(2);
  await putImages(presenterToken, 1);
  await putImages(presenterToken, 2);

  const res = await exports.default.fetch(url(presenterToken, "/slides/complete"), {
    method: "POST",
  });

  expect(res.status).toBe(204);
  expect((await exports.default.fetch(url(presenterToken))).status).toBe(200);
  expect((await exports.default.fetch(`http://example.com/api/join/${joinCode}`)).status).toBe(200);
  expect((await exports.default.fetch(`http://example.com/api/screen/${joinCode}`)).status).toBe(
    200,
  );
});

test("画像が1枚でも足りないとき完了は409を返し、発表は引けないままになる", async () => {
  const { presenterToken } = await createImporting(2);
  await putImages(presenterToken, 1);

  const res = await exports.default.fetch(url(presenterToken, "/slides/complete"), {
    method: "POST",
  });

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect((await exports.default.fetch(url(presenterToken))).status).toBe(404);
});

test("画像がそろったあとで PDF を入れ直していない発表に完了を送ったとき204を返す", async () => {
  const { presenterToken } = await create();

  const res = await exports.default.fetch(url(presenterToken, "/slides/complete"), {
    method: "POST",
  });

  expect(res.status).toBe(204);
});

test("参加リンクの文字列で完了を送ったとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await createImporting();

  const res = await exports.default.fetch(url(joinCode, "/slides/complete"), { method: "POST" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

function putPdf(
  token: string,
  {
    bytes = 1,
    contentLength,
    type = "application/pdf",
    pageCount = "2",
  }: { bytes?: number; contentLength?: number; type?: string; pageCount?: string } = {},
) {
  const query = new URLSearchParams({ filename: "other.pdf", pageCount });
  if (contentLength !== undefined) {
    return app.request(
      `/api/presenter/${token}/pdf?${query.toString()}`,
      {
        method: "PUT",
        headers: { "Content-Type": type, "Content-Length": String(contentLength) },
        body: new Uint8Array(bytes),
      },
      env,
    );
  }
  return exports.default.fetch(url(token, `/pdf?${query.toString()}`), {
    method: "PUT",
    headers: { "Content-Type": type },
    body: new Uint8Array(bytes),
  });
}

const complete = (token: string) =>
  exports.default.fetch(url(token, "/slides/complete"), { method: "POST" });

async function presenterSlides(token: string) {
  const res = await exports.default.fetch(url(token));
  const body: PresenterPresentation = await res.json();
  return body.slides;
}

async function pendingOf(id: string) {
  const rows = await createDb(env.DB)
    .select({
      slidesVersion: presentations.pendingSlidesVersion,
      pageCount: presentations.pendingPageCount,
    })
    .from(presentations)
    .where(eq(presentations.id, id));
  return rows[0];
}

async function storedPdfs(id: string) {
  const listed = await env.BUCKET.list({ prefix: `pdfs/${id}/` });
  return listed.objects.map((object) => object.key);
}

async function connect(path: string) {
  const res = await exports.default.fetch(`http://example.com/api/${path}/ws`, upgrade);
  const ws = res.webSocket;
  if (!ws) throw new Error("webSocket not found");
  const received: ServerMessage[] = [];
  ws.addEventListener("message", (event) => {
    received.push(JSON.parse(event.data as string));
  });
  ws.accept();
  await expect.poll(() => received.length).toBe(1);
  return { ws, received };
}

test("準備中の発表に PDF を入れ直して全ページの画像と完了を送ると、3種類の URL で新しいバージョンの画像を返し、発表名と参加リンクの文字列は変えない", async () => {
  const { presenterToken, joinCode, slidesVersion } = await create();

  expect((await putPdf(presenterToken, { pageCount: "2" })).status).toBe(204);
  await putImages(presenterToken, 1);
  await putImages(presenterToken, 2);
  expect((await complete(presenterToken)).status).toBe(204);

  const res = await exports.default.fetch(url(presenterToken));
  const body: PresenterPresentation = await res.json();
  const version = body.slides[0]?.imageUrl.split("/")[4];
  expect(version).toMatch(/^[A-Za-z0-9_-]{22}$/);
  expect(version).not.toBe(slidesVersion);
  expect(body).toMatchObject({ joinCode, presentationName: "slides" });
  expect(body.slides).toEqual(
    [1, 2].map((slideNumber) => ({
      thumbnailUrl: `/api/slide-images/${joinCode}/${version}/${slideNumber}/thumbnail.webp`,
      imageUrl: `/api/slide-images/${joinCode}/${version}/${slideNumber}/image.webp`,
      script: "",
    })),
  );
  for (const kind of ["screen", "join"]) {
    const other = await exports.default.fetch(`http://example.com/api/${kind}/${joinCode}`);
    const { slides }: ScreenPresentation = await other.json();
    expect(
      slides.map((slide) => slide.imageUrl),
      kind,
    ).toEqual(body.slides.map((slide) => slide.imageUrl));
  }
  const image = await exports.default.fetch(`http://example.com${body.slides[1]?.imageUrl}`);
  expect(image.status).toBe(200);
});

test("入れ直した PDF は新しいバージョンのキーに application/pdf で保存し、完了するまでは前のスライドを返す", async () => {
  const { id, presenterToken, joinCode } = await create();
  const before = await presenterSlides(presenterToken);

  await putPdf(presenterToken, { bytes: 4, pageCount: "2" });
  await putImages(presenterToken, 1);

  const pending = await pendingOf(id);
  expect(pending).toEqual({
    slidesVersion: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/),
    pageCount: 2,
  });
  const pdf = await env.BUCKET.get(`pdfs/${id}/${pending?.slidesVersion}.pdf`);
  expect(pdf?.httpMetadata?.contentType).toBe("application/pdf");
  expect(pdf?.size).toBe(4);
  expect(await presenterSlides(presenterToken)).toEqual(before);
  const screen = await exports.default.fetch(`http://example.com/api/screen/${joinCode}`);
  const { slides }: ScreenPresentation = await screen.json();
  expect(slides).toEqual(before.map(({ thumbnailUrl, imageUrl }) => ({ thumbnailUrl, imageUrl })));
});

test("ページ数を減らして入れ直したとき、同じ番号の台本は残り、新しいページ数を超える番号の台本は消える", async () => {
  const { presenterToken } = await create();
  for (const slideNumber of [1, 2, 3]) {
    await put(presenterToken, `/scripts/${slideNumber}`, { script: `${slideNumber}枚目` });
  }

  await putPdf(presenterToken, { pageCount: "2" });
  await putImages(presenterToken, 1);
  await putImages(presenterToken, 2);
  await complete(presenterToken);

  expect((await presenterSlides(presenterToken)).map((slide) => slide.script)).toEqual([
    "1枚目",
    "2枚目",
  ]);
});

test.each([
  { input: { type: "text/plain" }, status: 415, error: "unsupported_file_type" },
  { input: { contentLength: PDF_MAX_BYTES + 1 }, status: 413, error: "file_too_large" },
])(
  "$error になるファイルで入れ直したとき $status を返し、スライドも台本も変えずに何も保存しない",
  async ({ input, status, error }) => {
    const { id, presenterToken } = await create();
    await put(presenterToken, "/scripts/1", { script: "1枚目" });
    const before = await presenterSlides(presenterToken);

    const res = await putPdf(presenterToken, input);

    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ error });
    expect(await presenterSlides(presenterToken)).toEqual(before);
    expect(await pendingOf(id)).toEqual({ slidesVersion: null, pageCount: null });
    expect(await storedPdfs(id)).toEqual([]);
  },
);

test.each(["presenting", "ended"] as const)(
  "%s の発表で PDF を入れ直したとき409で invalid_state を返し、何も保存しない",
  async (state) => {
    const { id, presenterToken } = await create();
    await saveTestProgress(id, { state, currentSlide: 1, maxShownSlide: 1 });

    const res = await putPdf(presenterToken);

    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "invalid_state" });
    expect(await pendingOf(id)).toEqual({ slidesVersion: null, pageCount: null });
    expect(await storedPdfs(id)).toEqual([]);
  },
);

test("参加リンクの文字列で PDF を入れ直したとき404で presentation_not_found を返し、何も保存しない", async () => {
  const { id, joinCode } = await create();

  const res = await putPdf(joinCode);

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
  expect(await pendingOf(id)).toEqual({ slidesVersion: null, pageCount: null });
  expect(await storedPdfs(id)).toEqual([]);
});

test("入れ直している間に送った画像は入れ直したバージョンのキーに置き、スライド番号は新しいページ数で確かめる", async () => {
  const { id, presenterToken, joinCode } = await create();
  await putPdf(presenterToken, { pageCount: "2" });
  const pending = await pendingOf(id);

  expect((await putImages(presenterToken, 2)).status).toBe(204);
  const res = await putImages(presenterToken, 3);

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "slide_not_found" });
  expect(await storedKeys(joinCode)).toEqual([
    `slides/${joinCode}/${pending?.slidesVersion}/2/image.webp`,
    `slides/${joinCode}/${pending?.slidesVersion}/2/thumbnail.webp`,
  ]);
});

test("入れ直したバージョンの画像が足りないとき、前のバージョンの画像がそろっていても完了は409を返し、前のスライドのままにする", async () => {
  const { presenterToken, joinCode, slidesVersion } = await create();
  for (const slideNumber of [1, 2, 3]) {
    for (const file of ["thumbnail.webp", "image.webp"]) {
      await env.BUCKET.put(`slides/${joinCode}/${slidesVersion}/${slideNumber}/${file}`, "old");
    }
  }
  const before = await presenterSlides(presenterToken);
  await putPdf(presenterToken, { pageCount: "2" });
  await putImages(presenterToken, 1);

  const res = await complete(presenterToken);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await presenterSlides(presenterToken)).toEqual(before);
});

test("入れ直しの途中でもう一度入れ直したとき、後の PDF のバージョンとページ数で取り込む", async () => {
  const { id, presenterToken } = await create();
  await putPdf(presenterToken, { pageCount: "2" });
  const first = await pendingOf(id);

  await putPdf(presenterToken, { pageCount: "1" });
  await putImages(presenterToken, 1);

  const second = await pendingOf(id);
  expect(second?.slidesVersion).not.toBe(first?.slidesVersion);
  expect((await complete(presenterToken)).status).toBe(204);
  const slides = await presenterSlides(presenterToken);
  expect(slides).toHaveLength(1);
  expect(slides[0]?.imageUrl).toContain(`/${second?.slidesVersion}/`);
});

test("途中でやめた入れ直しの画像は、次の入れ直しの完了では数えない", async () => {
  const { presenterToken } = await create();
  await putPdf(presenterToken, { pageCount: "2" });
  await putImages(presenterToken, 1);
  await putImages(presenterToken, 2);

  await putPdf(presenterToken, { pageCount: "2" });
  const res = await complete(presenterToken);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await presenterSlides(presenterToken)).toHaveLength(3);
});

test("入れ直しを完了したとき、発表者用、表示用、参加リンクの接続に slides_changed が届く", async () => {
  const { presenterToken, joinCode } = await create();
  const connections = await Promise.all(
    [`presenter/${presenterToken}`, `screen/${joinCode}`, `join/${joinCode}`].map(connect),
  );

  await putPdf(presenterToken, { pageCount: "1" });
  await putImages(presenterToken, 1);
  await complete(presenterToken);

  for (const { ws, received } of connections) {
    await expect.poll(() => received.at(-1)).toEqual({ type: "slides_changed" });
    ws.close(1000);
  }
});

test("「！」が届いた発表を準備に戻して PDF を入れ直したとき409で invalid_state を返し、何も保存しない", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, {
    state: "preparing",
    currentSlide: 1,
    maxShownSlide: 1,
    startedAt: 1,
  });
  await saveTestExclamation(createDb(env.DB), id);

  const res = await putPdf(presenterToken);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await pendingOf(id)).toEqual({ slidesVersion: null, pageCount: null });
  expect(await storedPdfs(id)).toEqual([]);
});

test("準備に戻した発表で「！」が届いていなければ PDF を入れ直せて、完了すると現在のスライドと出した範囲を新しい枚数に収める", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, {
    state: "preparing",
    currentSlide: 3,
    maxShownSlide: 3,
    startedAt: 1,
  });

  expect((await putPdf(presenterToken, { pageCount: "2" })).status).toBe(204);
  await putImages(presenterToken, 1);
  await putImages(presenterToken, 2);
  expect((await complete(presenterToken)).status).toBe(204);

  expect(await env.PRESENTATION.getByName(id).getProgress()).toMatchObject({
    state: "preparing",
    currentSlide: 2,
    maxShownSlide: 2,
    startedAt: 1,
  });
});

test.each(["/start", "/end", "/prepare", "/resume"])(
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

test("発表中の発表を準備に戻したとき200で準備中と最後に出していたスライドを返す", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, { state: "presenting", currentSlide: 3, maxShownSlide: 3 });

  const res = await post(presenterToken, "/prepare");

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ state: "preparing", currentSlide: 3 });
});

test.each([
  ["準備に戻した", { state: "preparing", endedAt: null }],
  ["終了した", { state: "ended", endedAt: 3 }],
] as const)(
  "%s発表を発表に戻したとき200で発表中と最後に出していたスライドを返す",
  async (_, saved) => {
    const { id, presenterToken } = await create();
    await saveTestProgress(id, { ...saved, currentSlide: 2, maxShownSlide: 3, startedAt: 1 });

    const res = await post(presenterToken, "/resume");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ state: "presenting", currentSlide: 2 });
  },
);

test.each([
  ["一度も開始していない発表を準備に戻した", null, "/prepare"],
  ["一度も開始していない発表を発表に戻した", null, "/resume"],
  ["発表中の発表を発表に戻した", "presenting", "/resume"],
  ["終了した発表を準備に戻した", "ended", "/prepare"],
  ["準備に戻した発表を開始した", "preparing", "/start"],
] as const)("%sとき409で invalid_state を返す", async (_, state, path) => {
  const { id, presenterToken } = await create();
  if (state !== null) {
    await saveTestProgress(id, { state, currentSlide: 2, maxShownSlide: 2, startedAt: 1 });
  }

  const res = await post(presenterToken, path);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
});

test("終了した発表を発表に戻すと、届いた「！」と出した範囲を残し、開始の時刻を書き直して、戻る前の「！」を起点より前にする", async () => {
  const { id, presenterToken, joinCode } = await create();
  await saveTestProgress(id, {
    state: "ended",
    currentSlide: 2,
    maxShownSlide: 3,
    startedAt: 1,
    timerStartedAt: 2,
    endedAt: 4,
  });
  const exclamation = await saveTestExclamation(createDb(env.DB), id, { sentAt: 3 });
  const before = Date.now();

  await post(presenterToken, "/resume");

  const presentation: PresenterPresentation = await (
    await exports.default.fetch(url(presenterToken))
  ).json();
  expect(presentation).toMatchObject({ state: "presenting", currentSlide: 2, endedAt: null });
  expect(presentation.startedAt).toBeGreaterThanOrEqual(before);
  expect(await timer(presenterToken)).toEqual({ timerStartedAt: null });
  const list: ExclamationList = await (
    await exports.default.fetch(url(presenterToken, "/exclamations"))
  ).json();
  expect(list.exclamations).toEqual([exclamation]);
  expect(list.timeOrigin).toBe(presentation.startedAt);
  const audience: AudiencePresentation = await (
    await exports.default.fetch(`http://example.com/api/join/${joinCode}`)
  ).json();
  expect(audience).toMatchObject({ state: "presenting", maxShownSlide: 3, endedAt: null });
});

test("発表に戻してもう一度終了すると、終了の時刻が入り直す", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, {
    state: "ended",
    currentSlide: 2,
    maxShownSlide: 2,
    startedAt: 1,
    endedAt: 4,
  });

  await post(presenterToken, "/resume");
  await post(presenterToken, "/end");

  const { startedAt, endedAt }: PresenterPresentation = await (
    await exports.default.fetch(url(presenterToken))
  ).json();
  expect(startedAt).toBeGreaterThan(4);
  expect(endedAt).toBeGreaterThanOrEqual(startedAt ?? Infinity);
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

test("開始した直後の発表で経過時間を取ったとき200で止まっている状態を返す", async () => {
  const { presenterToken } = await create();
  await post(presenterToken, "/start");

  const res = await exports.default.fetch(url(presenterToken, "/timer"));

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ timerStartedAt: null });
});

test.each([
  ["発表中", "presenting"],
  ["終了した", "ended"],
] as const)("%sの発表で経過時間を取ったとき200で保存してある時刻を返す", async (_, state) => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, { state, currentSlide: 1, maxShownSlide: 1, timerStartedAt: 5 });

  const res = await exports.default.fetch(url(presenterToken, "/timer"));

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ timerStartedAt: 5 });
});

test("参加リンクの文字列で経過時間を始めたとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await create();

  const res = await exports.default.fetch(url(joinCode, "/timer/start"), { method: "POST" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("発表中の発表で経過時間を始めたとき200で始めた時刻を返して保存する", async () => {
  const { presenterToken } = await create();
  await post(presenterToken, "/start");
  const before = Date.now();

  const res = await post(presenterToken, "/timer/start");

  expect(res.status).toBe(200);
  const { timerStartedAt }: PresenterTimer = await res.json();
  expect(timerStartedAt).toBeGreaterThanOrEqual(before);
  expect(timerStartedAt).toBeLessThanOrEqual(Date.now());
  expect(await timer(presenterToken)).toEqual({ timerStartedAt });
});

test.each([
  ["動いている経過時間をもう一度始めた", "presenting", 5, "/timer/start"],
  ["準備中の発表で経過時間を始めた", "preparing", null, "/timer/start"],
  ["終了した発表で経過時間を始めた", "ended", null, "/timer/start"],
  ["準備中の発表で経過時間を0:00に戻した", "preparing", null, "/timer/reset"],
  ["終了した発表で経過時間を0:00に戻した", "ended", 5, "/timer/reset"],
] as const)(
  "%sとき409で invalid_state を返して経過時間を変えない",
  async (_, state, timerStartedAt, path) => {
    const { id, presenterToken } = await create();
    await saveTestProgress(id, { state, timerStartedAt });

    const res = await post(presenterToken, path);

    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "invalid_state" });
    expect(await timer(presenterToken)).toEqual({ timerStartedAt });
  },
);

test("参加リンクの文字列で経過時間を0:00に戻したとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await create();

  const res = await exports.default.fetch(url(joinCode, "/timer/reset"), { method: "POST" });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("動いている経過時間を0:00に戻したとき200で止まっている状態を返して保存する", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, {
    state: "presenting",
    currentSlide: 1,
    maxShownSlide: 1,
    timerStartedAt: 5,
  });

  const res = await post(presenterToken, "/timer/reset");

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ timerStartedAt: null });
  expect(await timer(presenterToken)).toEqual({ timerStartedAt: null });
});

const STARTED_AT = 1_765_000_000_000;
const TIMER_STARTED_AT = 1_765_000_060_000;

async function listExclamations(token: string) {
  const res = await exports.default.fetch(url(token, "/exclamations"));
  return { status: res.status, body: await res.json<ExclamationList>() };
}

test("経過時間を始めていない発表中の発表で「！」の一覧を取ったとき200で送信時刻の古い順の「！」と発表中になった時刻を起点に返す", async () => {
  const db = createDb(env.DB);
  const { id, presenterToken } = await createTestPresentation(db);
  await saveTestProgress(id, {
    state: "presenting",
    currentSlide: 1,
    maxShownSlide: 1,
    startedAt: STARTED_AT,
  });
  const later = await saveTestExclamation(db, id, { sentAt: STARTED_AT + 2000 });
  const earlier = await saveTestExclamation(db, id, { text: "すごい", sentAt: STARTED_AT + 1000 });
  const words = await saveExclamationWords(db, id, earlier.id, [{ text: "すごい" }]);
  await saveTestReaction(db, id, earlier.id, { kind: "wa" });
  await saveTestReaction(db, id, earlier.id, { kind: "atsui" });

  expect(await listExclamations(presenterToken)).toEqual({
    status: 200,
    body: {
      exclamations: [earlier, later],
      exclamationWords: [words],
      reactions: [{ exclamationId: earlier.id, counts: { wa: 1, atsui: 1 } }],
      timeOrigin: STARTED_AT,
    },
  });
});

test("経過時間を始めている発表中の発表で「！」の一覧を取ったとき起点に経過時間を始めた時刻を返す", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, {
    state: "presenting",
    currentSlide: 1,
    maxShownSlide: 1,
    startedAt: STARTED_AT,
    timerStartedAt: TIMER_STARTED_AT,
  });

  const { body } = await listExclamations(presenterToken);

  expect(body.timeOrigin).toBe(TIMER_STARTED_AT);
});

test("経過時間を始めている発表を終了したあとに「！」の一覧を取ったとき起点に経過時間を始めた時刻を返す", async () => {
  const { id, presenterToken } = await create();
  await saveTestProgress(id, {
    state: "presenting",
    currentSlide: 1,
    maxShownSlide: 1,
    startedAt: STARTED_AT,
    timerStartedAt: TIMER_STARTED_AT,
  });
  await exports.default.fetch(url(presenterToken, "/end"), { method: "POST" });

  const { body } = await listExclamations(presenterToken);

  expect(body.timeOrigin).toBe(TIMER_STARTED_AT);
});

test("準備中の発表で「！」の一覧を取ったとき200で空の一覧と null の起点を返す", async () => {
  const { presenterToken } = await create();

  expect(await listExclamations(presenterToken)).toEqual({
    status: 200,
    body: { exclamations: [], exclamationWords: [], reactions: [], timeOrigin: null },
  });
});

test("参加リンクの文字列で「！」の一覧を取ったとき404で presentation_not_found を返す", async () => {
  const { joinCode } = await create();

  expect(await listExclamations(joinCode)).toEqual({
    status: 404,
    body: { error: "presentation_not_found" },
  });
});
