import { env } from "cloudflare:workers";
import { expect, test } from "vitest";

test("ファイルを保存したとき同じ中身を読み出せる", async () => {
  const body = new Uint8Array([1, 2, 3]);
  await env.BUCKET.put("test/file", body, { httpMetadata: { contentType: "application/pdf" } });

  const object = await env.BUCKET.get("test/file");
  if (!object) throw new Error("object not found");
  expect(new Uint8Array(await object.arrayBuffer())).toEqual(body);
  expect(object.httpMetadata?.contentType).toBe("application/pdf");
});

test("保存していないキーを読んだとき null を返す", async () => {
  expect(await env.BUCKET.get("test/missing")).toBeNull();
});
