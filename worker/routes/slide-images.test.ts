import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";

const LONG_CACHE = "private, max-age=31536000, immutable";
const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3]);

const get = (key: string) => exports.default.fetch(`http://example.com/api/slide-images/${key}`);

test.each(["thumbnail.webp", "image.webp"])(
  "R2 に置いた %s を image/webp と長い期間の Cache-Control で返す",
  async (name) => {
    await env.BUCKET.put(`slides/IMG001/1/${name}`, webp);

    const res = await get(`IMG001/1/${name}`);

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/webp");
    expect(res.headers.get("Cache-Control")).toBe(LONG_CACHE);
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(webp);
  },
);

test("R2 にない画像は404で slide_image_not_found を返してキャッシュさせない", async () => {
  const res = await get("NONE01/1/image.webp");

  expect(res.status).toBe(404);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(await res.json()).toEqual({ error: "slide_image_not_found" });
});

test.each(["pdfs/PDF001.pdf", "..%2Fpdfs%2FPDF001.pdf", "%2E%2E/pdfs/PDF001.pdf"])(
  "%s では元の PDF を返さない",
  async (key) => {
    await env.BUCKET.put("pdfs/PDF001.pdf", "%PDF-");

    const res = await get(key);
    expect(res.status).toBe(404);
  },
);

test.each([
  "IMG001/0/image.webp",
  "IMG001/01/image.webp",
  "IMG001/1/image.png",
  "IMG-01/1/image.webp",
])("形の違う %s では R2 を読まずに404で slide_image_not_found を返す", async (key) => {
  await env.BUCKET.put("slides/IMG001/0/image.webp", webp);
  await env.BUCKET.put("slides/IMG001/01/image.webp", webp);
  await env.BUCKET.put("slides/IMG001/1/image.png", webp);
  await env.BUCKET.put("slides/IMG-01/1/image.webp", webp);

  const res = await get(key);

  expect(res.status).toBe(404);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(await res.json()).toEqual({ error: "slide_image_not_found" });
});

test("仮の URL には R2 を読まずに仮の画像を返す", async () => {
  const res = await get("stub/5/image.webp");

  expect(res.status).toBe(200);
  expect(res.headers.get("Content-Type")).toBe("image/webp");
  const body = new Uint8Array(await res.arrayBuffer());
  expect(new TextDecoder().decode(body.slice(8, 12))).toBe("WEBP");
});

test("仮の画像にないスライド番号は404で slide_image_not_found を返す", async () => {
  const res = await get("stub/6/image.webp");

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "slide_image_not_found" });
});
