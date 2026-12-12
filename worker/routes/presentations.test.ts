import { env, exports } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, expect, test, vi } from "vitest";
import { PDF_MAX_BYTES } from "@shared/limits";
import type { CreatedPresentation } from "@shared/presentation";
import { createDb } from "../db";
import { completeSlides } from "../db/presentations";
import { presentations } from "../db/schema";
import app from "../index";

const CHUNK_BYTES = 1024 * 1024;
const ZERO_CHUNK = new Uint8Array(CHUNK_BYTES);

// 大きな本文をメモリに一括確保せず、長さ既知のストリームで送る
function zeroStream(bytes: number) {
  const { readable, writable } = new FixedLengthStream(bytes);
  const writer = writable.getWriter();
  void (async () => {
    try {
      for (let remaining = bytes; remaining > 0; remaining -= CHUNK_BYTES) {
        await writer.write(
          remaining >= CHUNK_BYTES ? ZERO_CHUNK : ZERO_CHUNK.subarray(0, remaining),
        );
      }
      await writer.close();
    } catch (error) {
      await writer.abort(error).catch(() => {});
    }
  })();
  return readable;
}

type Input = {
  bytes?: number;
  body?: Uint8Array | ReadableStream<Uint8Array>;
  type?: string;
  filename?: string;
  pageCount?: string;
};

function create({
  bytes = 1,
  body = bytes > CHUNK_BYTES ? zeroStream(bytes) : new Uint8Array(bytes),
  type = "application/pdf",
  filename = "slides.pdf",
  pageCount = "1",
}: Input = {}) {
  const query = new URLSearchParams({ filename, pageCount });
  return exports.default.fetch(`http://example.com/api/presentations?${query.toString()}`, {
    method: "POST",
    headers: { "Content-Type": type },
    body,
  });
}

async function presentationName(res: Response) {
  const { joinCode } = (await res.json()) as CreatedPresentation;
  const rows = await createDb(env.DB)
    .select({ presentationName: presentations.presentationName })
    .from(presentations)
    .where(eq(presentations.joinCode, joinCode));
  return rows[0]?.presentationName;
}

// D1 や R2 を差し替えた env でルートを呼ぶ
function createWith(bindings: Partial<Env>) {
  const body = new Uint8Array([1, 2, 3]);
  return app.request(
    "/api/presentations?filename=slides.pdf&pageCount=1",
    {
      method: "POST",
      headers: { "Content-Type": "application/pdf", "Content-Length": String(body.length) },
      body,
    },
    { ...env, ...bindings },
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

const brokenDb = {
  prepare() {
    throw new Error("D1 unavailable");
  },
} as unknown as D1Database;

// 保存できた PDF のキーを覚える R2
function recordingBucket(remove: (key: string) => Promise<void> = (key) => env.BUCKET.delete(key)) {
  const stored: string[] = [];
  const bucket = {
    async put(...args: Parameters<R2Bucket["put"]>) {
      const object = await env.BUCKET.put(...args);
      stored.push(object.key);
      return object;
    },
    delete: remove,
  } as unknown as R2Bucket;
  return { bucket, stored };
}

test("上限ちょうどの PDF を送ったとき201で発表者用の文字列と参加リンクの文字列を返す", async () => {
  const res = await create({ bytes: PDF_MAX_BYTES });

  expect(res.status).toBe(201);
  expect(await res.json()).toEqual({
    presenterToken: expect.any(String),
    joinCode: expect.any(String),
  });
});

test("PDF を送ったとき送ったバイト列を application/pdf で R2 に保存し、.pdf を外したファイル名を発表名にしてページ数と一緒に D1 に保存する", async () => {
  const body = crypto.getRandomValues(new Uint8Array(1024));
  const filename = "発表 資料&最終版.pdf";

  const res = await create({ body, filename, pageCount: "12" });

  const { joinCode } = (await res.json()) as CreatedPresentation;
  const db = createDb(env.DB);
  const rows = await db
    .select({
      id: presentations.id,
      presentationName: presentations.presentationName,
      presenterName: presentations.presenterName,
      pageCount: presentations.pageCount,
      slidesCompletedAt: presentations.slidesCompletedAt,
      slidesVersion: presentations.slidesVersion,
    })
    .from(presentations)
    .where(eq(presentations.joinCode, joinCode));
  expect(rows).toEqual([
    {
      id: expect.any(String),
      presentationName: "発表 資料&最終版",
      presenterName: "",
      pageCount: 12,
      slidesCompletedAt: null,
      slidesVersion: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/),
    },
  ]);
  const pdf = await env.BUCKET.get(`pdfs/${rows[0]?.id}/${rows[0]?.slidesVersion}.pdf`);
  expect(pdf?.httpMetadata?.contentType).toBe("application/pdf");
  expect(new Uint8Array((await pdf?.arrayBuffer()) ?? new ArrayBuffer(0))).toEqual(body);
});

test("D1 に発表の行を作れなかったとき500で internal_error を返し保存した PDF を消す", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { bucket, stored } = recordingBucket();

  const res = await createWith({ DB: brokenDb, BUCKET: bucket });

  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: "internal_error" });
  expect(stored).toHaveLength(1);
  expect(stored[0]).toMatch(/^pdfs\/[A-Za-z0-9_-]{22}\/[A-Za-z0-9_-]{22}\.pdf$/);
  expect(await env.BUCKET.head(stored[0] ?? "")).toBeNull();
});

test("D1 に発表の行を作れず PDF も消せなかったとき500で internal_error を返す", async () => {
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const { bucket } = recordingBucket(() => Promise.reject(new Error("R2 unavailable")));

  const res = await createWith({ DB: brokenDb, BUCKET: bucket });

  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: "internal_error" });
  expect(consoleError).toHaveBeenCalledTimes(2);
  expect(consoleError.mock.calls[0]?.[0]).toEqual(new Error("R2 unavailable"));
});

test("R2 に PDF を保存できなかったとき500で internal_error を返し発表を増やさない", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const db = createDb(env.DB);
  const before = await db.$count(presentations);
  const BUCKET = {
    put() {
      throw new Error("R2 unavailable");
    },
  } as unknown as R2Bucket;

  const res = await createWith({ BUCKET });

  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: "internal_error" });
  expect(await db.$count(presentations)).toBe(before);
});

test("上限を1バイト超えた PDF を送ったとき413で file_too_large を返す", async () => {
  const res = await app.request(
    "/api/presentations?filename=slides.pdf&pageCount=1",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(PDF_MAX_BYTES + 1),
      },
      body: new Uint8Array(1),
    },
    env,
  );

  expect(res.status).toBe(413);
  expect(await res.json()).toEqual({ error: "file_too_large" });
});

test("PDF でないファイルを送ったとき415で unsupported_file_type を返す", async () => {
  const res = await create({ type: "text/plain" });

  expect(res.status).toBe(415);
  expect(await res.json()).toEqual({ error: "unsupported_file_type" });
});

test("本文が空のとき400で invalid_input を返す", async () => {
  const res = await create({ bytes: 0 });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("Content-Length がないとき400で invalid_input を返す", async () => {
  const res = await app.request(
    "/api/presentations?filename=slides.pdf&pageCount=1",
    { method: "POST", headers: { "Content-Type": "application/pdf" }, body: new Uint8Array(1) },
    env,
  );

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("ファイル名が空のとき400で invalid_input を返す", async () => {
  const res = await create({ filename: "" });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("ページ数が0のとき400で invalid_input を返す", async () => {
  const res = await create({ pageCount: "0" });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("作った発表は画像がそろうまで引けず、そろったあとは3種類の URL のどれからも引けて WebSocket をつなげる", async () => {
  const res = await create();
  const { presenterToken, joinCode } = (await res.json()) as CreatedPresentation;
  const upgrade = { headers: { Upgrade: "websocket" } };
  const paths = [`presenter/${presenterToken}`, `screen/${joinCode}`, `join/${joinCode}`];

  for (const path of paths) {
    const found = await exports.default.fetch(`http://example.com/api/${path}`);
    expect(found.status, path).toBe(404);
  }

  const db = createDb(env.DB);
  const [row] = await db
    .select({ id: presentations.id })
    .from(presentations)
    .where(eq(presentations.joinCode, joinCode));
  await completeSlides(db, row?.id ?? "");

  for (const path of paths) {
    const found = await exports.default.fetch(`http://example.com/api/${path}`);
    expect(found.status, path).toBe(200);

    const connected = await exports.default.fetch(`http://example.com/api/${path}/ws`, upgrade);
    expect(connected.status, path).toBe(101);
    connected.webSocket?.accept();
    connected.webSocket?.close(1000);
  }
});

test.each([
  ["大文字の拡張子", "SLIDES.PDF", "SLIDES"],
  [".pdf で終わらない名前", "slides.pdf.bak", "slides.pdf.bak"],
  ["拡張子だけの名前", ".pdf", ".pdf"],
])("ファイル名が%sのとき発表名は %s から %s になる", async (_, filename, expected) => {
  const res = await create({ filename });

  expect(res.status).toBe(201);
  expect(await presentationName(res)).toBe(expected);
});
