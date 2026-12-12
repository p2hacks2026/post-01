import { listDurableObjectIds, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import type { AudienceExclamationList, Exclamation } from "@shared/exclamation";
import type { ServerMessage } from "@shared/messages";
import { createDb } from "../db";
import { exclamationReactions, exclamations, presentations } from "../db/schema";
import { listExclamationWords, saveExclamationWords } from "../db/words";
import type { Progress } from "../durable-objects/presentation";
import {
  type AiAnswer,
  aiReply,
  createTestPresentation,
  saveTestExclamation,
  saveTestProgress,
  saveTestReaction,
  TEST_AUDIENCE_ID,
} from "../test-helpers";

const url = (joinCode: string, path = "") => `http://example.com/api/join/${joinCode}${path}`;
const upgrade = { headers: { Upgrade: "websocket" } };
const create = () => createTestPresentation(createDb(env.DB));

function send(joinCode: string, body: unknown) {
  return exports.default.fetch(url(joinCode, "/exclamations"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: `audience_id=${TEST_AUDIENCE_ID}` },
    body: JSON.stringify(body),
  });
}

const exclamation = { slideNumber: 1, position: { x: 0, y: 1 }, kind: "wa" };

// Workers AI は手元で動かないので、言葉を取り出す呼び出しの応答を決めておく
function replyWords(...answers: AiAnswer[][]) {
  return vi.spyOn(env.AI, "run").mockResolvedValue(aiReply(...answers) as never);
}

// 呼び出しごとに、AI に渡した user のプロンプトを記録し、reply の応答を返す
function recordAiCalls(reply: (call: number) => Promise<unknown>) {
  const prompts: string[] = [];
  vi.spyOn(env.AI, "run").mockImplementation(((
    _model: string,
    input: { messages: { content: string }[] },
  ) => {
    prompts.push(input.messages[1]?.content ?? "");
    return reply(prompts.length);
  }) as never);
  return prompts;
}

beforeEach(() => {
  replyWords();
});
const presenting: Partial<Progress> = { state: "presenting", currentSlide: 1, maxShownSlide: 1 };

async function createPresenting(progress: Partial<Progress> = {}) {
  const created = await create();
  await saveTestProgress(created.id, { ...presenting, ...progress });
  return created;
}

function savedExclamations(presentationId: string) {
  return createDb(env.DB)
    .select()
    .from(exclamations)
    .where(eq(exclamations.presentationId, presentationId));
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
  const { joinCode, slidesVersion } = await createTestPresentation(createDb(env.DB), {
    pageCount: 1,
  });
  const lower = joinCode.toLowerCase();

  const res = await exports.default.fetch(url(`${lower.slice(0, 3)}-${lower.slice(3)}`));

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    state: "preparing",
    currentSlide: null,
    startedAt: null,
    endedAt: null,
    presentationName: "slides",
    presenterName: "",
    slides: [
      {
        thumbnailUrl: `/api/slide-images/${joinCode}/${slidesVersion}/1/thumbnail.webp`,
        imageUrl: `/api/slide-images/${joinCode}/${slidesVersion}/1/image.webp`,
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

test.each([
  ["発表中", { state: "presenting", currentSlide: 2, maxShownSlide: 3, startedAt: 1 }, 1, null],
  ["終了", { state: "ended", currentSlide: 2, maxShownSlide: 3, startedAt: 1, endedAt: 2 }, 1, 2],
] as const)(
  "%sの発表を参加リンクの文字列で引いたとき200で開始と終了の時刻を返す",
  async (_, progress, startedAt, endedAt) => {
    const { id, joinCode } = await create();
    await saveTestProgress(id, progress);

    const res = await exports.default.fetch(url(joinCode));

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ startedAt, endedAt });
  },
);

test("発表名と発表者名を保存した発表を参加リンクの文字列で引いたとき200で保存した値を返し、台本は返さない", async () => {
  const db = createDb(env.DB);
  const { id, joinCode } = await create();
  await db
    .update(presentations)
    .set({ presentationName: "発表名", presenterName: "名前", scripts: { "1": "1枚目の台本" } })
    .where(eq(presentations.id, id));
  await saveTestProgress(id, { state: "ended", currentSlide: 1, maxShownSlide: 1 });

  const res = await exports.default.fetch(url(joinCode));

  expect(res.status).toBe(200);
  const body = await res.text();
  expect(JSON.parse(body)).toMatchObject({ presentationName: "発表名", presenterName: "名前" });
  expect(body).not.toContain("台本");
});

test("位置が1を超える「！」を送ったとき400で invalid_input を返す", async () => {
  const { joinCode } = await create();

  const res = await send(joinCode, { ...exclamation, position: { x: 1.1, y: 0 } });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("発表中の発表に送ったとき201でサーバーが受け取った時刻と22文字の ID を付けて保存した「！」を返す", async () => {
  const { id, joinCode } = await createPresenting();
  const before = Date.now();

  const res = await send(joinCode, { ...exclamation, text: "すごい", username: "taro" });

  const after = Date.now();
  expect(res.status).toBe(201);
  const body = (await res.json()) as Exclamation;
  expect(body).toMatchObject({ ...exclamation, text: "すごい", username: "taro" });
  expect(body.id).toMatch(/^[A-Za-z0-9_-]{22}$/);
  expect(body.sentAt).toBeGreaterThanOrEqual(before);
  expect(body.sentAt).toBeLessThanOrEqual(after);
  expect(await savedExclamations(id)).toEqual([
    {
      id: body.id,
      presentationId: id,
      slideNumber: 1,
      positionX: 0,
      positionY: 1,
      kind: "wa",
      text: "すごい",
      username: "taro",
      sentAt: new Date(body.sentAt),
    },
  ]);
});

test("発表中の発表に送ったとき3種類の接続すべてに応答と同じ「！」が届く", async () => {
  const { id, joinCode, presenterToken } = await createPresenting();
  const connections = await Promise.all([
    connect(`presenter/${presenterToken}`),
    connect(`screen/${joinCode}`),
    connect(`join/${joinCode}`),
  ]);

  const res = await send(joinCode, exclamation);

  expect(res.status).toBe(201);
  const body = await res.json();
  for (const { ws, received } of connections) {
    await expect.poll(() => received.length).toBe(2);
    expect(received[1]).toEqual({ type: "exclamation_added", exclamation: body });
    ws.close(1000);
  }
  expect(await savedExclamations(id)).toHaveLength(1);
});

test("文章付きの「！」を送ったとき「！」を配ったあとで、取り出した言葉を保存して発表者用の接続にだけ配る", async () => {
  const { id, joinCode, presenterToken } = await createPresenting();
  const db = createDb(env.DB);
  await saveExclamationWords(db, id, "earlier", [{ text: "おじかわいい" }]);
  replyWords([
    { text: "おじ可愛い", number: 1 },
    { text: "完成度は高くない", number: 2 },
  ]);
  const presenter = await connect(`presenter/${presenterToken}`);
  const audience = await connect(`join/${joinCode}`);

  const res = await send(joinCode, { ...exclamation, text: "おじ可愛いけど完成度は高くない" });

  const body = await res.json<Exclamation>();
  await expect.poll(() => presenter.received.length).toBe(3);
  const added = (await listExclamationWords(db, id)).find((item) => item.exclamationId === body.id);
  expect(added?.words.map((word) => word.text)).toEqual(["おじかわいい", "完成度は高くない"]);
  expect(presenter.received.slice(1)).toEqual([
    { type: "exclamation_added", exclamation: body },
    { type: "exclamation_words_added", ...added },
  ]);
  expect(audience.received).toHaveLength(2);
  presenter.ws.close(1000);
  audience.ws.close(1000);
});

test("言葉を取り出す呼び出しが失敗したとき、文章をそのまま1つの言葉にして保存する", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(env.AI, "run").mockRejectedValue(new Error("capacity exceeded"));
  const { id, joinCode } = await createPresenting();

  const res = await send(joinCode, { ...exclamation, text: "デモ見たい" });

  const body = await res.json<Exclamation>();
  await expect
    .poll(() => listExclamationWords(createDb(env.DB), id))
    .toEqual([{ exclamationId: body.id, words: [{ id: expect.any(String), text: "デモ見たい" }] }]);
});

test("AI が答えている間に届いた表記違いの同じ反応は、次の呼び出しでまとめて渡し、前の呼び出しで足した言葉にまとめる", async () => {
  let answerFirst = () => {};
  const firstAnswered = new Promise<void>((resolve) => {
    answerFirst = resolve;
  });
  const prompts = recordAiCalls(async (call) => {
    if (call > 1) {
      return aiReply([{ text: "おじ可愛い", number: 1 }], [{ text: "かわいいおじ", number: 1 }]);
    }
    await firstAnswered;
    return aiReply([{ text: "おじかわいい", number: 1 }]);
  });
  const { id, joinCode } = await createPresenting();
  const db = createDb(env.DB);

  await send(joinCode, { ...exclamation, text: "おじかわいい" });
  await expect.poll(() => prompts.length).toBe(1);
  await send(joinCode, { ...exclamation, text: "おじ可愛い" });
  await send(joinCode, { ...exclamation, text: "かわいいおじ" });
  answerFirst();

  await expect.poll(async () => (await listExclamationWords(db, id)).length).toBe(3);
  expect(prompts).toHaveLength(2);
  expect(prompts[1]).toBe(
    "既出の言葉:\n1. おじかわいい\n\nコメント:\nA. おじ可愛い\nB. かわいいおじ",
  );
  const ids = (await listExclamationWords(db, id)).flatMap((item) => item.words.map((w) => w.id));
  expect(new Set(ids).size).toBe(1);
});

test("まとめて渡した呼び出しが失敗したとき、まとめたコメントをそれぞれ文章のまま1つの言葉にする", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  let answerFirst = () => {};
  const firstAnswered = new Promise<void>((resolve) => {
    answerFirst = resolve;
  });
  const prompts = recordAiCalls(async (call) => {
    if (call > 1) throw new Error("capacity exceeded");
    await firstAnswered;
    return aiReply([{ text: "おじかわいい", number: 1 }]);
  });
  const { id, joinCode } = await createPresenting();
  const db = createDb(env.DB);

  await send(joinCode, { ...exclamation, text: "おじかわいい" });
  await expect.poll(() => prompts.length).toBe(1);
  await send(joinCode, { ...exclamation, text: "おじ可愛い" });
  await send(joinCode, { ...exclamation, text: "かわいいおじ" });
  answerFirst();

  await expect.poll(async () => (await listExclamationWords(db, id)).length).toBe(3);
  expect(prompts).toHaveLength(2);
  const texts = (await listExclamationWords(db, id)).flatMap((item) =>
    item.words.map((w) => w.text),
  );
  expect(texts.toSorted()).toEqual(["おじかわいい", "おじ可愛い", "かわいいおじ"].toSorted());
});

test("文章のない「！」を送ったとき言葉を取り出さない", async () => {
  const run = replyWords();
  const { id, joinCode } = await createPresenting();

  await send(joinCode, exclamation);

  expect(run).not.toHaveBeenCalled();
  expect(await listExclamationWords(createDb(env.DB), id)).toEqual([]);
});

test("文章とユーザーネームのない「！」を送ったときどちらも null で保存する", async () => {
  const { id, joinCode } = await createPresenting();

  const res = await send(joinCode, exclamation);

  expect(res.status).toBe(201);
  expect(await res.json()).toMatchObject({ text: null, username: null });
  expect(await savedExclamations(id)).toMatchObject([{ text: null, username: null }]);
});

test("空白だけの文章と空のユーザーネームの「！」を送ったときどちらも null で保存する", async () => {
  const { id, joinCode } = await createPresenting();

  const res = await send(joinCode, { ...exclamation, text: " 　", username: "" });

  expect(res.status).toBe(201);
  expect(await res.json()).toMatchObject({ text: null, username: null });
  expect(await savedExclamations(id)).toMatchObject([{ text: null, username: null }]);
});

test("出した中で最大のスライド番号ちょうどの「！」を送ったとき201を返す", async () => {
  const { joinCode } = await createPresenting({ currentSlide: 1, maxShownSlide: 2 });

  const res = await send(joinCode, { ...exclamation, slideNumber: 2 });

  expect(res.status).toBe(201);
});

test("出した中で最大のスライド番号を超える「！」を送ったとき404で slide_not_found を返して保存しない", async () => {
  const { id, joinCode } = await createPresenting({ currentSlide: 1, maxShownSlide: 2 });

  const res = await send(joinCode, { ...exclamation, slideNumber: 3 });

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "slide_not_found" });
  expect(await savedExclamations(id)).toEqual([]);
});

test("文章があり位置とスライド番号のない「！」を送ったとき201で、発表者が出しているスライドの番号と null の位置で保存して配り、一覧でも返す", async () => {
  const { id, joinCode } = await createPresenting({ currentSlide: 2, maxShownSlide: 3 });
  const { ws, received } = await connect(`join/${joinCode}`);

  const res = await send(joinCode, { kind: "wa", text: "すごい" });

  expect(res.status).toBe(201);
  const body = (await res.json()) as Exclamation;
  expect(body).toMatchObject({ slideNumber: 2, position: null, kind: "wa", text: "すごい" });
  await expect.poll(() => received.length).toBe(2);
  expect(received[1]).toEqual({ type: "exclamation_added", exclamation: body });
  ws.close(1000);
  expect(await savedExclamations(id)).toMatchObject([
    { slideNumber: 2, positionX: null, positionY: null },
  ]);
  const list = await listExclamations(joinCode);
  expect((await list.json<AudienceExclamationList>()).exclamations).toEqual([body]);
});

test.each([
  ["文章がない", {}],
  ["文章が空", { text: "" }],
  ["文章が空白だけ", { text: " 　" }],
])(
  "%sうえに位置とスライド番号のない「！」を送ったとき400で invalid_input を返して保存しない",
  async (_, body) => {
    const { id, joinCode } = await createPresenting();

    const res = await send(joinCode, { kind: "wa", ...body });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_input" });
    expect(await savedExclamations(id)).toEqual([]);
  },
);

test.each([
  ["スライド番号だけ", { slideNumber: 1 }],
  ["位置だけ", { position: { x: 0, y: 1 } }],
])(
  "%sを付けた文章のある「！」を送ったとき400で invalid_input を返して保存しない",
  async (_, body) => {
    const { id, joinCode } = await createPresenting();

    const res = await send(joinCode, { kind: "wa", text: "すごい", ...body });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_input" });
    expect(await savedExclamations(id)).toEqual([]);
  },
);

test("準備中の発表に送ったとき409で invalid_state を返して保存しない", async () => {
  const { id, joinCode } = await create();

  const res = await send(joinCode, exclamation);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await savedExclamations(id)).toEqual([]);
});

test("終了した発表に送ったとき409で invalid_state を返して保存しない", async () => {
  const { id, joinCode } = await createPresenting({ state: "ended" });

  const res = await send(joinCode, exclamation);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await savedExclamations(id)).toEqual([]);
});

test("発表者用の文字列で送ったとき404で presentation_not_found を返す", async () => {
  const { presenterToken } = await createPresenting();

  const res = await send(presenterToken, exclamation);

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("発行していない文字列に「！」を送ったとき404で presentation_not_found を返す", async () => {
  const res = await send("ABC123", exclamation);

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

  expect(await message).toEqual({
    type: "snapshot",
    state: "preparing",
    currentSlide: null,
    startedAt: null,
  });
  ws.close(1000);

  const created = (await durableObjectIds()).filter((objectId) => !before.includes(objectId));
  expect(created).toEqual([env.PRESENTATION.idFromName(id).toString()]);
});

function listExclamations(joinCode: string) {
  return exports.default.fetch(url(joinCode, "/exclamations"));
}

test("終了した発表で「！」の一覧を取ったとき200で発表のすべての「！」を送信時刻の古い順に起点と一緒に返す", async () => {
  const db = createDb(env.DB);
  const { id, joinCode } = await create();
  await saveTestProgress(id, {
    state: "ended",
    currentSlide: 2,
    maxShownSlide: 2,
    startedAt: 1_765_000_000_000,
    timerStartedAt: 1_765_000_060_000,
  });
  const second = await saveTestExclamation(db, id, { slideNumber: 1, sentAt: 1_765_000_090_000 });
  const first = await saveTestExclamation(db, id, {
    slideNumber: 2,
    text: "草",
    username: "はなこ",
    sentAt: 1_765_000_030_000,
  });
  const words = await saveExclamationWords(db, id, first.id, [{ text: "草" }]);

  const res = await listExclamations(joinCode);

  expect(res.status).toBe(200);
  expect(await res.json<AudienceExclamationList>()).toEqual({
    exclamations: [first, second],
    exclamationWords: [words],
    reactions: [],
    timeOrigin: 1_765_000_060_000,
    myReactions: [],
  });
});

test("発表者用の文字列で「！」の一覧を取ったとき404で presentation_not_found を返す", async () => {
  const { presenterToken } = await create();

  const res = await listExclamations(presenterToken);

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

test("発行していない文字列で「！」の一覧を取ったとき404で presentation_not_found を返す", async () => {
  const res = await listExclamations("ABC123");

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "presentation_not_found" });
});

const ME = TEST_AUDIENCE_ID;
const OTHER = "b".repeat(22);

function react(
  method: "PUT" | "DELETE",
  joinCode: string,
  exclamationId: string,
  kind = "wa",
  audienceId: string | null = ME,
) {
  return exports.default.fetch(url(joinCode, `/exclamations/${exclamationId}/reactions/${kind}`), {
    method,
    headers: audienceId === null ? {} : { Cookie: `audience_id=${audienceId}` },
  });
}

function savedReactions(presentationId: string) {
  return createDb(env.DB)
    .select()
    .from(exclamationReactions)
    .where(eq(exclamationReactions.presentationId, presentationId));
}

async function createWithComment(progress: Partial<Progress> = presenting) {
  const created = await create();
  await saveTestProgress(created.id, progress);
  const comment = await saveTestExclamation(createDb(env.DB), created.id, { text: "すごい" });
  return { ...created, comment };
}

function audienceCookie(res: Response) {
  return res.headers.get("Set-Cookie")?.match(/^audience_id=([^;]+)/)?.[1];
}

test("発表中のコメントにリアクションを付けたとき204で保存し、そのコメントの件数を presenter と join の接続に配り、screen の接続には配らない", async () => {
  const { id, joinCode, presenterToken, comment } = await createWithComment();
  await saveTestReaction(createDb(env.DB), id, comment.id, { kind: "atsui", audienceId: OTHER });
  const presenter = await connect(`presenter/${presenterToken}`);
  const screen = await connect(`screen/${joinCode}`);
  const audience = await connect(`join/${joinCode}`);

  const res = await react("PUT", joinCode, comment.id, "wa");

  expect(res.status).toBe(204);
  expect(await savedReactions(id)).toContainEqual({
    exclamationId: comment.id,
    kind: "wa",
    audienceId: ME,
    presentationId: id,
  });
  const changed = {
    type: "exclamation_reactions_changed",
    exclamationId: comment.id,
    counts: { wa: 1, atsui: 1 },
  };
  for (const { received } of [presenter, audience]) {
    await expect.poll(() => received.length).toBe(2);
    expect(received[1]).toEqual(changed);
  }
  expect(screen.received).toHaveLength(1);
  for (const { ws } of [presenter, screen, audience]) ws.close(1000);
});

test("同じ本人が同じ種類を2回付けたとき、どちらも204で1件のままにし、2回目は配らない", async () => {
  const { id, joinCode, comment } = await createWithComment();
  const audience = await connect(`join/${joinCode}`);

  expect((await react("PUT", joinCode, comment.id, "wa")).status).toBe(204);
  expect((await react("PUT", joinCode, comment.id, "wa")).status).toBe(204);
  await react("PUT", joinCode, comment.id, "atsui");

  await expect.poll(() => audience.received.length).toBe(3);
  expect(audience.received.slice(1)).toEqual([
    { type: "exclamation_reactions_changed", exclamationId: comment.id, counts: { wa: 1 } },
    {
      type: "exclamation_reactions_changed",
      exclamationId: comment.id,
      counts: { wa: 1, atsui: 1 },
    },
  ]);
  expect((await savedReactions(id)).filter((row) => row.kind === "wa")).toHaveLength(1);
  audience.ws.close(1000);
});

test("ほかの人が付けた種類を付けたとき、件数が人数分になる", async () => {
  const { joinCode, comment } = await createWithComment();
  const audience = await connect(`join/${joinCode}`);

  await react("PUT", joinCode, comment.id, "wa", OTHER);
  await react("PUT", joinCode, comment.id, "wa", ME);

  await expect.poll(() => audience.received.length).toBe(3);
  expect(audience.received[2]).toEqual({
    type: "exclamation_reactions_changed",
    exclamationId: comment.id,
    counts: { wa: 2 },
  });
  audience.ws.close(1000);
});

test("付けた種類を外したとき204で行を消し、0件の種類を除いた件数を presenter と join の接続に配り、screen の接続には配らない", async () => {
  const { id, joinCode, presenterToken, comment } = await createWithComment();
  await saveTestReaction(createDb(env.DB), id, comment.id);
  const presenter = await connect(`presenter/${presenterToken}`);
  const screen = await connect(`screen/${joinCode}`);
  const audience = await connect(`join/${joinCode}`);

  const res = await react("DELETE", joinCode, comment.id, "wa");

  expect(res.status).toBe(204);
  expect(await savedReactions(id)).toEqual([]);
  for (const { received } of [presenter, audience]) {
    await expect.poll(() => received.length).toBe(2);
    expect(received[1]).toEqual({
      type: "exclamation_reactions_changed",
      exclamationId: comment.id,
      counts: {},
    });
  }
  expect(screen.received).toHaveLength(1);
  for (const { ws } of [presenter, screen, audience]) ws.close(1000);
});

test("付けていない種類を外したとき204を返し、ほかの人のリアクションを消さず、配らない", async () => {
  const { id, joinCode, comment } = await createWithComment();
  await react("PUT", joinCode, comment.id, "wa", OTHER);
  const audience = await connect(`join/${joinCode}`);

  expect((await react("DELETE", joinCode, comment.id, "wa", ME)).status).toBe(204);
  await react("PUT", joinCode, comment.id, "atsui", ME);

  await expect.poll(() => audience.received.length).toBe(2);
  expect(audience.received[1]).toEqual({
    type: "exclamation_reactions_changed",
    exclamationId: comment.id,
    counts: { wa: 1, atsui: 1 },
  });
  expect(await savedReactions(id)).toHaveLength(2);
  audience.ws.close(1000);
});

test("文章のない「！」に付けたとき404で comment_not_found を返して保存しない", async () => {
  const { id, joinCode } = await createPresenting();
  const reaction = await saveTestExclamation(createDb(env.DB), id);

  const res = await react("PUT", joinCode, reaction.id);

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "comment_not_found" });
  expect(await savedReactions(id)).toEqual([]);
});

test("ない ID の「！」に付けたとき404で comment_not_found を返す", async () => {
  const { joinCode } = await createWithComment();

  const res = await react("PUT", joinCode, "missing");

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "comment_not_found" });
});

test("別の発表のコメントの ID で付けたとき404で comment_not_found を返して保存しない", async () => {
  const { joinCode } = await createWithComment();
  const other = await createWithComment();

  const res = await react("PUT", joinCode, other.comment.id);

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "comment_not_found" });
  expect(await savedReactions(other.id)).toEqual([]);
});

test("ない ID の「！」から外したとき404で comment_not_found を返す", async () => {
  const { joinCode } = await createWithComment();

  const res = await react("DELETE", joinCode, "missing");

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "comment_not_found" });
});

test.each(["PUT", "DELETE"] as const)(
  "定義にない種類を %s で送ったとき400で invalid_input を返す",
  async (method) => {
    const { joinCode, comment } = await createWithComment();

    const res = await react(method, joinCode, comment.id, "unknown");

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_input" });
  },
);

test("文章のない「！」から外したとき404で comment_not_found を返す", async () => {
  const { id, joinCode } = await createPresenting();
  const reaction = await saveTestExclamation(createDb(env.DB), id);

  const res = await react("DELETE", joinCode, reaction.id);

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "comment_not_found" });
});

test("準備中の発表のコメントに付けたとき409で invalid_state を返して保存しない", async () => {
  const { id, joinCode, comment } = await createWithComment({ state: "preparing" });

  const res = await react("PUT", joinCode, comment.id);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await savedReactions(id)).toEqual([]);
});

test("準備中の発表のコメントから外したとき409で invalid_state を返して消さない", async () => {
  const { id, joinCode, comment } = await createWithComment({ state: "preparing" });
  await saveTestReaction(createDb(env.DB), id, comment.id);

  const res = await react("DELETE", joinCode, comment.id);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await savedReactions(id)).toHaveLength(1);
});

test("終了した発表のコメントに付けたとき409で invalid_state を返して保存しない", async () => {
  const { id, joinCode, comment } = await createWithComment({ ...presenting, state: "ended" });

  const res = await react("PUT", joinCode, comment.id);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await savedReactions(id)).toEqual([]);
});

test("終了した発表のコメントから外したとき409で invalid_state を返して消さない", async () => {
  const { id, joinCode, comment } = await createWithComment({ ...presenting, state: "ended" });
  await saveTestReaction(createDb(env.DB), id, comment.id);

  const res = await react("DELETE", joinCode, comment.id);

  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ error: "invalid_state" });
  expect(await savedReactions(id)).toHaveLength(1);
});

test.each(["PUT", "DELETE"] as const)(
  "発行していない文字列に %s で送ったとき404で presentation_not_found を返す",
  async (method) => {
    const res = await react(method, "ABC123", "missing");

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "presentation_not_found" });
  },
);

test.each([
  ["cookie なし", null],
  ["形の違う cookie", "short"],
])("%sで付けたとき400で invalid_input を返し、保存しない", async (_, audienceId) => {
  const { id, joinCode, comment } = await createWithComment();

  const res = await react("PUT", joinCode, comment.id, "wa", audienceId);

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
  expect(await savedReactions(id)).toEqual([]);
});

test("cookie なしで「！」を送ったとき400で invalid_input を返し、保存しない", async () => {
  const { id, joinCode } = await createPresenting();

  const res = await sendAs(joinCode, {});

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
  expect(await savedExclamations(id)).toEqual([]);
});

test("cookie なしで発表を引いたとき、22文字の本人の ID を HttpOnly の cookie で発行する", async () => {
  const { joinCode } = await createPresenting();

  const res = await exports.default.fetch(url(joinCode));

  expect(res.status).toBe(200);
  const cookie = res.headers.get("Set-Cookie") ?? "";
  expect(cookie).toMatch(/HttpOnly/);
  expect(cookie).toMatch(/Path=\/api\/join/);
  expect(audienceCookie(res)).toMatch(/^[A-Za-z0-9_-]{22}$/);
});

test("本人の ID の cookie があるとき、cookie を発行し直さない", async () => {
  const { joinCode, comment } = await createWithComment();

  const res = await react("PUT", joinCode, comment.id);

  expect(res.headers.get("Set-Cookie")).toBeNull();
});

test("「！」の一覧を取ったとき、コメントごとの種類別の件数と、本人が付けた種類を返す", async () => {
  const { id, joinCode, comment } = await createWithComment();
  const db = createDb(env.DB);
  const other = await saveTestExclamation(db, id, { text: "なるほど" });
  await react("PUT", joinCode, comment.id, "atsui", ME);
  await react("PUT", joinCode, comment.id, "wa", ME);
  await react("PUT", joinCode, comment.id, "wa", OTHER);
  await react("PUT", joinCode, other.id, "naruhodo", OTHER);

  const res = await exports.default.fetch(url(joinCode, "/exclamations"), {
    headers: { Cookie: `audience_id=${ME}` },
  });

  expect(res.status).toBe(200);
  const body = await res.json<AudienceExclamationList>();
  expect(body.reactions).toHaveLength(2);
  expect(body.reactions).toEqual(
    expect.arrayContaining([
      { exclamationId: comment.id, counts: { wa: 2, atsui: 1 } },
      { exclamationId: other.id, counts: { naruhodo: 1 } },
    ]),
  );
  expect(body.myReactions).toEqual([{ exclamationId: comment.id, kinds: ["wa", "atsui"] }]);
});

test("cookie なしで「！」の一覧を取ったとき、本人の ID を発行し、本人が付けた種類を空で返す", async () => {
  const { joinCode, comment } = await createWithComment();
  await react("PUT", joinCode, comment.id, "wa", OTHER);

  const res = await listExclamations(joinCode);

  expect(audienceCookie(res)).toMatch(/^[A-Za-z0-9_-]{22}$/);
  const body = await res.json<AudienceExclamationList>();
  expect(body.reactions).toEqual([{ exclamationId: comment.id, counts: { wa: 1 } }]);
  expect(body.myReactions).toEqual([]);
});

function sendAs(joinCode: string, headers: Record<string, string>, body: unknown = exclamation) {
  return exports.default.fetch(url(joinCode, "/exclamations"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

const cookieOf = (audienceId: string) => ({ Cookie: `audience_id=${audienceId}` });

test("同じ聴取者が10秒に11件目の「！」を送ったとき429で too_many_requests を返し、保存も配信もせず、ほかの聴取者は送れる", async () => {
  const { id, joinCode } = await createPresenting();
  const audience = await connect(`join/${joinCode}`);
  for (let i = 0; i < 10; i++) {
    expect((await sendAs(joinCode, cookieOf(ME))).status).toBe(201);
  }

  const res = await sendAs(joinCode, cookieOf(ME), { kind: "wa", text: "11件目" });

  expect(res.status).toBe(429);
  expect(await res.json()).toEqual({ error: "too_many_requests" });
  expect((await sendAs(joinCode, cookieOf(OTHER))).status).toBe(201);
  await expect.poll(() => audience.received.length).toBe(12);
  expect(audience.received.filter((message) => message.type === "exclamation_added")).toHaveLength(
    11,
  );
  expect(await savedExclamations(id)).toHaveLength(11);
  expect((await savedExclamations(id)).map(({ text }) => text)).not.toContain("11件目");
  audience.ws.close(1000);
});

test("文章のある「！」と文章のない「！」は同じ枠で数える", async () => {
  const { joinCode } = await createPresenting();
  for (let i = 0; i < 5; i++) {
    expect((await sendAs(joinCode, cookieOf(ME))).status).toBe(201);
    expect((await sendAs(joinCode, cookieOf(ME), { kind: "wa", text: "すごい" })).status).toBe(201);
  }

  expect((await sendAs(joinCode, cookieOf(ME))).status).toBe(429);
});

test("発表中でない発表への「！」は回数に数えない", async () => {
  const { id, joinCode } = await createPresenting({ state: "preparing", currentSlide: null });
  for (let i = 0; i < 10; i++) {
    expect((await sendAs(joinCode, cookieOf(ME))).status).toBe(409);
  }
  await runInDurableObject(env.PRESENTATION.getByName(id), (_, state) => {
    state.storage.sql.exec("UPDATE progress SET value = ?", JSON.stringify(presenting));
  });

  expect((await sendAs(joinCode, cookieOf(ME))).status).toBe(201);
});

test("同じ聴取者が10秒に11回目のリアクションの付け外しをしたとき429で too_many_requests を返し、保存も配信もせず、ほかの聴取者は付けられる", async () => {
  const { id, joinCode, comment } = await createWithComment();
  const audience = await connect(`join/${joinCode}`);
  for (let i = 0; i < 5; i++) {
    expect((await react("PUT", joinCode, comment.id, "wa", ME)).status).toBe(204);
    expect((await react("DELETE", joinCode, comment.id, "wa", ME)).status).toBe(204);
  }

  const res = await react("PUT", joinCode, comment.id, "atsui", ME);

  expect(res.status).toBe(429);
  expect(await res.json()).toEqual({ error: "too_many_requests" });
  expect((await react("PUT", joinCode, comment.id, "wa", OTHER)).status).toBe(204);
  await expect.poll(() => audience.received.length).toBe(12);
  expect(audience.received.at(-1)).toEqual({
    type: "exclamation_reactions_changed",
    exclamationId: comment.id,
    counts: { wa: 1 },
  });
  expect(await savedReactions(id)).toEqual([
    expect.objectContaining({ audienceId: OTHER, kind: "wa" }),
  ]);
  audience.ws.close(1000);
});

test("「！」とリアクションの付け外しは別の枠で数える", async () => {
  const { joinCode, comment } = await createWithComment();
  for (let i = 0; i < 10; i++) {
    expect((await sendAs(joinCode, cookieOf(ME))).status).toBe(201);
  }

  expect((await react("PUT", joinCode, comment.id, "wa", ME)).status).toBe(204);
});
