import { validator } from "hono/validator";
import * as z from "zod";
import { apiError } from "@shared/api-error";
import { EXCLAMATION_KIND_IDS } from "@shared/exclamation-kinds";
import { PDF_MAX_BYTES, SLIDE_IMAGE_MAX_BYTES } from "@shared/limits";

export function jsonInput<Schema extends z.ZodType>(schema: Schema) {
  return validator("json", (value, c) => {
    const parsed = schema.safeParse(value);
    return parsed.success ? parsed.data : c.json(apiError("invalid_input"), 400);
  });
}

const reactionParamSchema = z.object({
  joinCode: z.string(),
  exclamationId: z.string(),
  kind: z.enum(EXCLAMATION_KIND_IDS),
});

export const reactionParam = validator("param", (value, c) => {
  const parsed = reactionParamSchema.safeParse(value);
  return parsed.success ? parsed.data : c.json(apiError("invalid_input"), 400);
});

const pdfQuerySchema = z.object({
  filename: z.string().min(1),
  pageCount: z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number),
});

// PDF は本文そのもので受け取り、本文を読まずにヘッダーで確かめる
export const pdfUpload = validator("query", (value, c) => {
  const length = Number(c.req.header("Content-Length"));
  if (!Number.isInteger(length) || length <= 0) return c.json(apiError("invalid_input"), 400);
  if (c.req.header("Content-Type") !== "application/pdf") {
    return c.json(apiError("unsupported_file_type"), 415);
  }
  if (length > PDF_MAX_BYTES) return c.json(apiError("file_too_large"), 413);
  const parsed = pdfQuerySchema.safeParse(value);
  return parsed.success ? parsed.data : c.json(apiError("invalid_input"), 400);
});

// 一覧用と表示用の2枚に、フォームの区切りの分を足した大きさ
export const SLIDE_IMAGES_BODY_MAX_BYTES = 2 * SLIDE_IMAGE_MAX_BYTES + 64 * 1024;

export const slideImagesForm = validator("form", async (value, c) => {
  const { thumbnail, image } = value;
  if (!(thumbnail instanceof File) || !(image instanceof File)) {
    return c.json(apiError("invalid_input"), 400);
  }
  if (!(await isWebp(thumbnail)) || !(await isWebp(image))) {
    return c.json(apiError("unsupported_file_type"), 415);
  }
  if (thumbnail.size > SLIDE_IMAGE_MAX_BYTES || image.size > SLIDE_IMAGE_MAX_BYTES) {
    return c.json(apiError("file_too_large"), 413);
  }
  return { thumbnail, image };
});

// File.type は送る側が名乗った値なので、先頭の RIFF と WEBP も見る
async function isWebp(file: File) {
  if (file.type !== "image/webp") return false;
  const header = String.fromCharCode(...new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  return header.startsWith("RIFF") && header.slice(8) === "WEBP";
}
