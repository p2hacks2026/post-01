import { Hono } from "hono";
import { apiError } from "@shared/api-error";
import { STUB_IMAGE_KEY_PREFIX, stubImage } from "../stub";

const imageHeaders = {
  "Content-Type": "image/webp",
  "Cache-Control": "private, max-age=31536000, immutable",
};

export const slideImages = new Hono<{ Bindings: Env }>().get("/:key{.+}", async (c) => {
  const key = c.req.param("key");
  const body = key.startsWith(STUB_IMAGE_KEY_PREFIX)
    ? stubImage(key)
    : (await c.env.BUCKET.get(`slides/${key}`))?.body;
  if (body === undefined) {
    return c.json(apiError("slide_image_not_found"), 404, { "Cache-Control": "no-store" });
  }
  return c.body(body, 200, imageHeaders);
});
