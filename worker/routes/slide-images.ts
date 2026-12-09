import { Hono } from "hono";
import { validator } from "hono/validator";
import * as z from "zod";
import { apiError } from "@shared/api-error";
import { STUB_JOIN_CODE, stubImage } from "../stub";

const notFoundHeaders = { "Cache-Control": "no-store" };
const imageHeaders = {
  "Content-Type": "image/webp",
  "Cache-Control": "private, max-age=31536000, immutable",
};

const slideImageParamSchema = z.object({
  joinCode: z.string().regex(/^[0-9A-Za-z]+$/),
  slideNumber: z.string().regex(/^[1-9]\d*$/),
  file: z.enum(["thumbnail.webp", "image.webp"]),
});

const slideImageParam = validator("param", (value, c) => {
  const parsed = slideImageParamSchema.safeParse(value);
  return parsed.success
    ? parsed.data
    : c.json(apiError("slide_image_not_found"), 404, notFoundHeaders);
});

export const slideImages = new Hono<{ Bindings: Env }>().get(
  "/:joinCode/:slideNumber/:file",
  slideImageParam,
  async (c) => {
    const { joinCode, slideNumber, file } = c.req.valid("param");
    const body =
      joinCode === STUB_JOIN_CODE
        ? stubImage(slideNumber, file)
        : (await c.env.BUCKET.get(`slides/${joinCode}/${slideNumber}/${file}`))?.body;
    if (body === undefined) {
      return c.json(apiError("slide_image_not_found"), 404, notFoundHeaders);
    }
    return c.body(body, 200, imageHeaders);
  },
);
