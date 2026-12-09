import { validator } from "hono/validator";
import * as z from "zod";
import { apiError } from "@shared/api-error";
import { PDF_MAX_BYTES } from "@shared/limits";

export function jsonInput<Schema extends z.ZodType>(schema: Schema) {
  return validator("json", (value, c) => {
    const parsed = schema.safeParse(value);
    return parsed.success ? parsed.data : c.json(apiError("invalid_input"), 400);
  });
}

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

export const slideImagesForm = validator("form", (value, c) => {
  const { thumbnail, image } = value;
  if (!(thumbnail instanceof File) || !(image instanceof File)) {
    return c.json(apiError("invalid_input"), 400);
  }
  if (thumbnail.type !== "image/webp" || image.type !== "image/webp") {
    return c.json(apiError("unsupported_file_type"), 415);
  }
  return { thumbnail, image };
});
