import { evictDurableObject, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import type { ServerMessage } from "@shared/messages";
import { createDb } from "../db";
import type { Presentation } from "./presentation";
import { createTestPresentation, saveTestProgress } from "../test-helpers";

const message: ServerMessage = { type: "current_slide_changed", currentSlide: 2 };
const another: ServerMessage = { type: "current_slide_changed", currentSlide: 3 };

async function connect(path: string, headers: Record<string, string> = {}) {
  const res = await exports.default.fetch(`http://example.com/api/${path}/ws`, {
    headers: { Upgrade: "websocket", ...headers },
  });
  const ws = res.webSocket;
  if (!ws) throw new Error("webSocket not found");
  const received: ServerMessage[] = [];
  const waiting: ((message: ServerMessage) => void)[] = [];
  ws.addEventListener("message", (event) => {
    if (event.data === "pong") return;
    const parsed = JSON.parse(event.data as string) as ServerMessage;
    const resolve = waiting.shift();
    if (resolve) resolve(parsed);
    else received.push(parsed);
  });
  ws.accept();
  const next = () => {
    const first = received.shift();
    if (first) return Promise.resolve(first);
    return new Promise<ServerMessage>((resolve) => waiting.push(resolve));
  };
  return { ws, next };
}

async function setUp() {
  const { id, presenterToken, joinCode } = await createTestPresentation(createDb(env.DB));
  const presenter = await connect(`presenter/${presenterToken}`);
  const screen = await connect(`screen/${joinCode}`);
  const join = await connect(`join/${joinCode}`);
  for (const connection of [presenter, screen, join]) await connection.next();
  return { id, stub: env.PRESENTATION.getByName(id), presenter, screen, join };
}

test("値がまだ保存されていない発表につないだとき準備中の snapshot が届く", async () => {
  const { presenterToken, joinCode } = await createTestPresentation(createDb(env.DB));

  for (const path of [`presenter/${presenterToken}`, `screen/${joinCode}`, `join/${joinCode}`]) {
    const { ws, next } = await connect(path);
    expect(await next(), path).toEqual({
      type: "snapshot",
      state: "preparing",
      currentSlide: null,
      startedAt: null,
    });
    ws.close(1000);
  }
});

test("ping を送ると pong が返る", async () => {
  const { presenterToken } = await createTestPresentation(createDb(env.DB));
  const { ws, next } = await connect(`presenter/${presenterToken}`);
  await next();
  const reply = new Promise((resolve) => {
    ws.addEventListener("message", (event) => resolve(event.data), { once: true });
  });
  ws.send("ping");
  expect(await reply).toBe("pong");
  ws.close(1000);
});

test("値が保存されている発表につないだとき表の状態と現在のスライドと開始の時刻の snapshot が届く", async () => {
  const { id, joinCode } = await createTestPresentation(createDb(env.DB));
  await saveTestProgress(id, {
    state: "presenting",
    currentSlide: 3,
    maxShownSlide: 4,
    startedAt: 1,
    timerStartedAt: null,
  });

  const { ws, next } = await connect(`join/${joinCode}`);

  expect(await next()).toEqual({
    type: "snapshot",
    state: "presenting",
    currentSlide: 3,
    startedAt: 1,
  });
  ws.close(1000);
});

test("値がまだ保存されていないとき getProgress は準備中の既定値を返す", async () => {
  const { id } = await createTestPresentation(createDb(env.DB));

  expect(await env.PRESENTATION.getByName(id).getProgress()).toEqual({
    state: "preparing",
    currentSlide: null,
    maxShownSlide: 0,
    startedAt: null,
    timerStartedAt: null,
    endedAt: null,
  });
});

test("保存した JSON にないキーを getProgress は既定値で補う", async () => {
  const { id } = await createTestPresentation(createDb(env.DB));
  await saveTestProgress(id, { state: "ended", currentSlide: 5 });

  expect(await env.PRESENTATION.getByName(id).getProgress()).toEqual({
    state: "ended",
    currentSlide: 5,
    maxShownSlide: 0,
    startedAt: null,
    timerStartedAt: null,
    endedAt: null,
  });
});

test("broadcast を呼ぶと3種類のルートからつないだすべての接続に届く", async () => {
  const { stub, presenter, screen, join } = await setUp();

  await stub.broadcast(message);

  for (const connection of [presenter, screen, join]) {
    expect(await connection.next()).toEqual(message);
    connection.ws.close(1000);
  }
});

test("broadcast に種類を渡すとその種類のルートからつないだ接続にだけ届く", async () => {
  const { stub, presenter, screen, join } = await setUp();

  await stub.broadcast(message, ["presenter"]);
  await stub.broadcast(another);

  expect(await presenter.next()).toEqual(message);
  expect(await screen.next()).toEqual(another);
  expect(await join.next()).toEqual(another);
  for (const connection of [presenter, screen, join]) connection.ws.close(1000);
});

test("画面が種類のヘッダーを送ってもルートが決めた種類で扱う", async () => {
  const { id, joinCode } = await createTestPresentation(createDb(env.DB));
  const join = await connect(`join/${joinCode}`, { "X-Connection-Kind": "presenter" });
  await join.next();
  const stub = env.PRESENTATION.getByName(id);

  await stub.broadcast(message, ["presenter"]);
  await stub.broadcast(another, ["join"]);

  expect(await join.next()).toEqual(another);
  join.ws.close(1000);
});

test("Hibernation のあとも接続の種類と保存した値が残る", async () => {
  const { id, stub, presenter, screen, join } = await setUp();
  await saveTestProgress(id, { state: "presenting", currentSlide: 2 });

  await evictDurableObject(stub);
  await stub.broadcast(message, ["screen"]);
  await stub.broadcast(another);

  expect(await presenter.next()).toEqual(another);
  expect(await screen.next()).toEqual(message);
  expect(await join.next()).toEqual(another);
  expect((await stub.getProgress()).currentSlide).toBe(2);
  for (const connection of [presenter, screen, join]) connection.ws.close(1000);
});

test("閉じかけの接続があってもほかの接続に届く", async () => {
  const { stub, presenter, screen, join } = await setUp();

  await runInDurableObject(stub, (instance: Presentation, state) => {
    for (const ws of state.getWebSockets("screen")) ws.close(1000);
    instance.broadcast(message);
  });

  expect(await presenter.next()).toEqual(message);
  expect(await join.next()).toEqual(message);
  for (const connection of [presenter, screen, join]) connection.ws.close(1000);
});

test("種類のヘッダーがないリクエストではつながずに例外を投げる", async () => {
  const { id } = await createTestPresentation(createDb(env.DB));

  const res = env.PRESENTATION.getByName(id).fetch("http://example.com/", {
    headers: { Upgrade: "websocket" },
  });

  await expect(res).rejects.toThrow("invalid connection kind");
  expect(
    await runInDurableObject(
      env.PRESENTATION.getByName(id),
      (_, state) => state.getWebSockets().length,
    ),
  ).toBe(0);
});

test("準備中の発表を start で開始すると値を保存してすべての接続に state_changed が届く", async () => {
  const { stub, presenter, screen, join } = await setUp();
  const before = Date.now();

  const result = await stub.start();

  expect(result).toEqual({ ok: true, progress: { state: "presenting", currentSlide: 1 } });
  const progress = await stub.getProgress();
  expect(progress).toMatchObject({
    state: "presenting",
    currentSlide: 1,
    maxShownSlide: 1,
    timerStartedAt: null,
  });
  expect(progress.startedAt).toBeGreaterThanOrEqual(before);
  expect(progress.startedAt).toBeLessThanOrEqual(Date.now());
  for (const connection of [presenter, screen, join]) {
    expect(await connection.next()).toEqual({
      type: "state_changed",
      state: "presenting",
      currentSlide: 1,
      startedAt: progress.startedAt,
    });
    connection.ws.close(1000);
  }
});

test("start で開始したあとにつないだ接続には発表中の snapshot が届く", async () => {
  const { id, joinCode } = await createTestPresentation(createDb(env.DB));
  const stub = env.PRESENTATION.getByName(id);
  await stub.start();
  const { startedAt } = await stub.getProgress();

  const { ws, next } = await connect(`join/${joinCode}`);

  expect(await next()).toEqual({
    type: "snapshot",
    state: "presenting",
    currentSlide: 1,
    startedAt,
  });
  ws.close(1000);
});

test("発表中の発表を end で終了すると状態と終了した時刻だけを変えてすべての接続に state_changed が届く", async () => {
  const { id, stub, presenter, screen, join } = await setUp();
  const presenting = {
    state: "presenting",
    currentSlide: 3,
    maxShownSlide: 4,
    startedAt: 1,
    timerStartedAt: 2,
    endedAt: null,
  } as const;
  await saveTestProgress(id, presenting);
  const before = Date.now();

  const result = await stub.end();

  expect(result).toEqual({ ok: true, progress: { state: "ended", currentSlide: 3 } });
  const progress = await stub.getProgress();
  expect(progress).toEqual({ ...presenting, state: "ended", endedAt: expect.any(Number) });
  expect(progress.endedAt).toBeGreaterThanOrEqual(before);
  expect(progress.endedAt).toBeLessThanOrEqual(Date.now());
  for (const connection of [presenter, screen, join]) {
    expect(await connection.next()).toEqual({
      type: "state_changed",
      state: "ended",
      currentSlide: 3,
      startedAt: 1,
    });
    connection.ws.close(1000);
  }
});

test.each([
  ["準備中の発表を end で終了する", "preparing", "end"],
  ["発表中の発表を start で開始する", "presenting", "start"],
  ["終了した発表を start で開始する", "ended", "start"],
  ["終了した発表を end で終了する", "ended", "end"],
] as const)("%sとき invalid_state を返して保存も配信もしない", async (_, state, method) => {
  const { id, stub, presenter, screen, join } = await setUp();
  const saved = {
    state,
    currentSlide: state === "preparing" ? null : 2,
    maxShownSlide: state === "preparing" ? 0 : 2,
    startedAt: state === "preparing" ? null : 1,
    timerStartedAt: null,
    endedAt: state === "ended" ? 3 : null,
  };
  await saveTestProgress(id, saved);

  const result = await (method === "start" ? stub.start() : stub.end());
  await stub.broadcast(message);

  expect(result).toEqual({ ok: false, error: "invalid_state" });
  expect(await stub.getProgress()).toEqual(saved);
  for (const connection of [presenter, screen, join]) {
    expect(await connection.next()).toEqual(message);
    connection.ws.close(1000);
  }
});

test("発表中の発表を prepare で準備に戻すと状態だけを変えてすべての接続に state_changed が届く", async () => {
  const { id, stub, presenter, screen, join } = await setUp();
  const presenting = {
    state: "presenting",
    currentSlide: 3,
    maxShownSlide: 4,
    startedAt: 1,
    timerStartedAt: 2,
    endedAt: null,
  } as const;
  await saveTestProgress(id, presenting);

  const result = await stub.prepare();

  expect(result).toEqual({ ok: true, progress: { state: "preparing", currentSlide: 3 } });
  expect(await stub.getProgress()).toEqual({ ...presenting, state: "preparing" });
  for (const connection of [presenter, screen, join]) {
    expect(await connection.next()).toEqual({
      type: "state_changed",
      state: "preparing",
      currentSlide: 3,
      startedAt: 1,
    });
    connection.ws.close(1000);
  }
});

test("準備に戻したあとにつないだ接続には最後に出していたスライドを持つ準備中の snapshot が届く", async () => {
  const { id, joinCode } = await createTestPresentation(createDb(env.DB));
  const stub = env.PRESENTATION.getByName(id);
  await stub.start();
  await stub.switchSlide(2, 3);
  await stub.prepare();
  const { startedAt } = await stub.getProgress();

  const { ws, next } = await connect(`join/${joinCode}`);

  expect(startedAt).not.toBeNull();
  expect(await next()).toEqual({
    type: "snapshot",
    state: "preparing",
    currentSlide: 2,
    startedAt,
  });
  ws.close(1000);
});

test.each([
  ["準備に戻した発表", "preparing", null],
  ["終了した発表", "ended", 4],
] as const)(
  "%sを resume で発表に戻すとスライドと出した範囲を残し、開始の時刻を書き直して経過時間と終了の時刻を null に戻す",
  async (_, state, endedAt) => {
    const { id, stub, presenter, screen, join } = await setUp();
    const saved = {
      state,
      currentSlide: 3,
      maxShownSlide: 4,
      startedAt: 1,
      timerStartedAt: 2,
      endedAt,
    };
    await saveTestProgress(id, saved);
    const before = Date.now();

    const result = await stub.resume();
    await stub.broadcast(message);

    expect(result).toEqual({ ok: true, progress: { state: "presenting", currentSlide: 3 } });
    const progress = await stub.getProgress();
    expect(progress).toEqual({
      ...saved,
      state: "presenting",
      startedAt: expect.any(Number),
      timerStartedAt: null,
      endedAt: null,
    });
    expect(progress.startedAt).toBeGreaterThanOrEqual(before);
    expect(progress.startedAt).toBeLessThanOrEqual(Date.now());
    for (const connection of [presenter, screen, join]) {
      expect(await connection.next()).toEqual({
        type: "state_changed",
        state: "presenting",
        currentSlide: 3,
        startedAt: progress.startedAt,
      });
    }
    expect(await presenter.next()).toEqual({ type: "timer_changed", timerStartedAt: null });
    for (const connection of [presenter, screen, join]) {
      expect(await connection.next()).toEqual(message);
      connection.ws.close(1000);
    }
  },
);

const neverStarted = {
  state: "preparing",
  currentSlide: null,
  maxShownSlide: 0,
  startedAt: null,
  timerStartedAt: null,
  endedAt: null,
} as const;
const started = { currentSlide: 2, maxShownSlide: 2, startedAt: 1, timerStartedAt: null } as const;

test.each([
  ["一度も開始していない発表を resume で発表に戻す", neverStarted, "resume"],
  [
    "発表中の発表を resume で発表に戻す",
    { ...started, state: "presenting", endedAt: null },
    "resume",
  ],
  ["一度も開始していない発表を prepare で準備に戻す", neverStarted, "prepare"],
  ["終了した発表を prepare で準備に戻す", { ...started, state: "ended", endedAt: 3 }, "prepare"],
  [
    "準備に戻した発表を start で開始する",
    { ...started, state: "preparing", endedAt: null },
    "start",
  ],
] as const)("%sとき invalid_state を返して保存も配信もしない", async (_, saved, method) => {
  const { id, stub, presenter, screen, join } = await setUp();
  await saveTestProgress(id, saved);

  const result = await stub[method]();
  await stub.broadcast(message);

  expect(result).toEqual({ ok: false, error: "invalid_state" });
  expect(await stub.getProgress()).toEqual(saved);
  for (const connection of [presenter, screen, join]) {
    expect(await connection.next()).toEqual(message);
    connection.ws.close(1000);
  }
});

test.each([
  [
    "現在のスライドが枚数を超える",
    { currentSlide: 5, maxShownSlide: 6 },
    { currentSlide: 3, maxShownSlide: 3 },
  ],
  [
    "出した範囲だけが枚数を超える",
    { currentSlide: 2, maxShownSlide: 5 },
    { currentSlide: 2, maxShownSlide: 3 },
  ],
  [
    "どちらも枚数に収まっている",
    { currentSlide: 2, maxShownSlide: 3 },
    { currentSlide: 2, maxShownSlide: 3 },
  ],
  [
    "一度も開始していない",
    { currentSlide: null, maxShownSlide: 0 },
    { currentSlide: null, maxShownSlide: 0 },
  ],
] as const)(
  "%sとき fitSlides は現在のスライドと出した範囲を枚数に収め、何も配らない",
  async (_, before, after) => {
    const { id, stub, presenter, screen, join } = await setUp();
    const saved = {
      ...neverStarted,
      ...before,
      startedAt: before.currentSlide === null ? null : 1,
    };
    await saveTestProgress(id, saved);

    const result = await stub.fitSlides(3);
    await stub.broadcast(message);

    expect(result).toEqual({
      ok: true,
      progress: { state: "preparing", currentSlide: after.currentSlide },
    });
    expect(await stub.getProgress()).toEqual({ ...saved, ...after });
    for (const connection of [presenter, screen, join]) {
      expect(await connection.next()).toEqual(message);
      connection.ws.close(1000);
    }
  },
);

test("発表中に switchSlide を呼ぶと現在のスライドと出した中で最大の番号を保存して3種類の接続に配る", async () => {
  const { id, stub, presenter, screen, join } = await setUp();
  await saveTestProgress(id, { state: "presenting", currentSlide: 1, maxShownSlide: 1 });

  const result = await stub.switchSlide(3, 3);

  expect(result).toEqual({ ok: true, progress: { state: "presenting", currentSlide: 3 } });
  expect(await stub.getProgress()).toMatchObject({ currentSlide: 3, maxShownSlide: 3 });
  for (const connection of [presenter, screen, join]) {
    expect(await connection.next()).toEqual({ type: "current_slide_changed", currentSlide: 3 });
    connection.ws.close(1000);
  }
});

test("前のスライドに戻しても出した中で最大の番号は下がらない", async () => {
  const { id } = await createTestPresentation(createDb(env.DB));
  await saveTestProgress(id, { state: "presenting", currentSlide: 3, maxShownSlide: 3 });
  const stub = env.PRESENTATION.getByName(id);

  await stub.switchSlide(1, 3);

  expect(await stub.getProgress()).toMatchObject({ currentSlide: 1, maxShownSlide: 3 });
});

test("現在のスライドと同じ番号でも保存して配る", async () => {
  const { id, stub, presenter, screen, join } = await setUp();
  await saveTestProgress(id, { state: "presenting", currentSlide: 2, maxShownSlide: 2 });

  const result = await stub.switchSlide(2, 3);

  expect(result.ok).toBe(true);
  for (const connection of [presenter, screen, join]) {
    expect(await connection.next()).toEqual({ type: "current_slide_changed", currentSlide: 2 });
    connection.ws.close(1000);
  }
});

test.each([
  { name: "準備中", progress: undefined },
  { name: "終了", progress: { state: "ended", currentSlide: 2, maxShownSlide: 2 } as const },
])(
  "$name の発表で switchSlide を呼ぶと invalid_state を返して保存も配信もしない",
  async ({ progress }) => {
    const { id, stub, presenter, screen, join } = await setUp();
    if (progress) await saveTestProgress(id, progress);
    const before = await stub.getProgress();

    const result = await stub.switchSlide(1, 3);

    expect(result).toEqual({ ok: false, error: "invalid_state" });
    expect(await stub.getProgress()).toEqual(before);
    await stub.broadcast(message);
    expect(await presenter.next()).toEqual(message);
    for (const connection of [presenter, screen, join]) connection.ws.close(1000);
  },
);

test("スライドの枚数を超える番号で switchSlide を呼ぶと slide_not_found を返して保存も配信もしない", async () => {
  const { id, stub, presenter, screen, join } = await setUp();
  await saveTestProgress(id, { state: "presenting", currentSlide: 1, maxShownSlide: 1 });
  const before = await stub.getProgress();

  const result = await stub.switchSlide(4, 3);

  expect(result).toEqual({ ok: false, error: "slide_not_found" });
  expect(await stub.getProgress()).toEqual(before);
  await stub.broadcast(message);
  expect(await presenter.next()).toEqual(message);
  for (const connection of [presenter, screen, join]) connection.ws.close(1000);
});

const presenting = {
  state: "presenting",
  currentSlide: 2,
  maxShownSlide: 3,
  startedAt: 1,
  timerStartedAt: null,
  endedAt: null,
} as const;

test("止まっている経過時間を startTimer で始めると時刻を保存して発表者の接続にだけ timer_changed が届く", async () => {
  const { id, stub, presenter, screen, join } = await setUp();
  await saveTestProgress(id, presenting);

  const result = await stub.startTimer(5);
  await stub.broadcast(message);

  expect(result).toEqual({ ok: true, progress: { state: "presenting", currentSlide: 2 } });
  expect(await stub.getProgress()).toEqual({ ...presenting, timerStartedAt: 5 });
  expect(await presenter.next()).toEqual({ type: "timer_changed", timerStartedAt: 5 });
  for (const connection of [presenter, screen, join]) {
    expect(await connection.next()).toEqual(message);
    connection.ws.close(1000);
  }
});

test.each([5, null])(
  "経過時間が %s のとき resetTimer で null を保存してほかの値は変えず発表者の接続にだけ timer_changed が届く",
  async (timerStartedAt) => {
    const { id, stub, presenter, screen, join } = await setUp();
    await saveTestProgress(id, { ...presenting, timerStartedAt });

    const result = await stub.resetTimer();
    await stub.broadcast(message);

    expect(result).toEqual({ ok: true, progress: { state: "presenting", currentSlide: 2 } });
    expect(await stub.getProgress()).toEqual(presenting);
    expect(await presenter.next()).toEqual({ type: "timer_changed", timerStartedAt: null });
    for (const connection of [presenter, screen, join]) {
      expect(await connection.next()).toEqual(message);
      connection.ws.close(1000);
    }
  },
);

test.each([
  ["動いている経過時間を startTimer でもう一度始める", "presenting", 1, "startTimer"],
  ["準備中の発表で startTimer を呼ぶ", "preparing", null, "startTimer"],
  ["終了した発表で startTimer を呼ぶ", "ended", null, "startTimer"],
  ["準備中の発表で resetTimer を呼ぶ", "preparing", null, "resetTimer"],
  ["終了した発表で resetTimer を呼ぶ", "ended", 1, "resetTimer"],
] as const)(
  "%sとき invalid_state を返して保存も配信もしない",
  async (_, state, timerStartedAt, method) => {
    const { id, stub, presenter, screen, join } = await setUp();
    const saved = { ...presenting, state, timerStartedAt };
    await saveTestProgress(id, saved);

    const result = await (method === "startTimer" ? stub.startTimer(5) : stub.resetTimer());
    await stub.broadcast(message);

    expect(result).toEqual({ ok: false, error: "invalid_state" });
    expect(await stub.getProgress()).toEqual(saved);
    for (const connection of [presenter, screen, join]) {
      expect(await connection.next()).toEqual(message);
      connection.ws.close(1000);
    }
  },
);

test("admitAudience は時間枠に10回受け付けたあとは断り、時間枠が過ぎればまた受け付け、ほかの相手は数えない", async () => {
  const { id } = await createTestPresentation(createDb(env.DB));
  await saveTestProgress(id, { state: "presenting", currentSlide: 1, maxShownSlide: 1 });
  const stub = env.PRESENTATION.getByName(id);
  const start = 1_000_000;
  for (let i = 0; i < 10; i++) {
    expect((await stub.admitAudience("me", start + i)).limited).toBe(false);
  }

  expect((await stub.admitAudience("me", start + 9_999)).limited).toBe(true);
  expect((await stub.admitAudience("other", start + 9_999)).limited).toBe(false);
  expect((await stub.admitAudience("me", start + 10_000)).limited).toBe(false);
  expect((await stub.admitAudience("me", start + 10_000)).limited).toBe(true);
});
