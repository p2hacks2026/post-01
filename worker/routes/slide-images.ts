import { Hono } from "hono";
import { apiError } from "@shared/api-error";
import { STUB_IMAGE_KEY_PREFIX, stubImage } from "../stub";

export const slideImages = new Hono<{ Bindings: Env }>().get("/:key{.+}", (c) => {
  if (!c.req.param("key").startsWith(STUB_IMAGE_KEY_PREFIX)) {
    return c.json(apiError("slide_image_not_found"), 404);
  }
  return c.body(stubImage, 200, { "Content-Type": "image/webp" });
});
