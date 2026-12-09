import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import { PDF_MAX_BYTES } from "@shared/limits";
import type { CreatedPresentation } from "@shared/presentation";
import app from "../index";

type Input = { bytes?: number; type?: string; filename?: string; pageCount?: string };

function create({
  bytes = 1,
  type = "application/pdf",
  filename = "slides.pdf",
  pageCount = "1",
}: Input = {}) {
  const query = new URLSearchParams({ filename, pageCount });
  return exports.default.fetch(`http://example.com/api/presentations?${query}`, {
    method: "POST",
    headers: { "Content-Type": type },
    body: new Uint8Array(bytes),
  });
}

test("上限ちょうどの PDF を送ったとき201で発表者用の文字列と参加リンクの文字列を返す", async () => {
  const res = await create({ bytes: PDF_MAX_BYTES });

  expect(res.status).toBe(201);
  expect(await res.json()).toEqual({
    presenterToken: expect.any(String),
    joinCode: expect.any(String),
  });
});

test("上限を1バイト超えた PDF を送ったとき413で file_too_large を返す", async () => {
  const res = await create({ bytes: PDF_MAX_BYTES + 1 });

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

test("作った発表の文字列で3種類の URL のどれからも発表を引けて WebSocket をつなげる", async () => {
  const res = await create();
  const { presenterToken, joinCode } = (await res.json()) as CreatedPresentation;
  const upgrade = { headers: { Upgrade: "websocket" } };

  for (const path of [`presenter/${presenterToken}`, `screen/${joinCode}`, `join/${joinCode}`]) {
    const found = await exports.default.fetch(`http://example.com/api/${path}`);
    expect(found.status, path).toBe(200);

    const connected = await exports.default.fetch(`http://example.com/api/${path}/ws`, upgrade);
    expect(connected.status, path).toBe(101);
    connected.webSocket?.accept();
    connected.webSocket?.close(1000);
  }
});
