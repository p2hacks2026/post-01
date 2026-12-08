import { exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import { PDF_MAX_BYTES } from "@shared/limits";
import type { CreatedPresentation } from "@shared/presentation";

function create(pdf?: File) {
  const body = new FormData();
  if (pdf) body.set("pdf", pdf);
  return exports.default.fetch("http://example.com/api/presentations", { method: "POST", body });
}

function pdfOf(bytes: number) {
  return new File([new Uint8Array(bytes)], "slides.pdf", { type: "application/pdf" });
}

test("上限ちょうどの PDF を送ったとき201で発表者用の文字列と参加リンクの文字列を返す", async () => {
  const res = await create(pdfOf(PDF_MAX_BYTES));

  expect(res.status).toBe(201);
  expect(await res.json()).toEqual({
    presenterToken: expect.any(String),
    joinCode: expect.any(String),
  });
});

test("上限を1バイト超えた PDF を送ったとき413で file_too_large を返す", async () => {
  const res = await create(pdfOf(PDF_MAX_BYTES + 1));

  expect(res.status).toBe(413);
  expect(await res.json()).toEqual({ error: "file_too_large" });
});

test("PDF でないファイルを送ったとき415で unsupported_file_type を返す", async () => {
  const res = await create(new File(["hello"], "slides.txt", { type: "text/plain" }));

  expect(res.status).toBe(415);
  expect(await res.json()).toEqual({ error: "unsupported_file_type" });
});

test("ファイルを送らなかったとき400で invalid_input を返す", async () => {
  const res = await create();

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});

test("作った発表の文字列で3種類の URL のどれからも発表を引けて WebSocket をつなげる", async () => {
  const res = await create(pdfOf(1));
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
