import { validator } from "hono/validator";
import type * as z from "zod";
import { apiError } from "@shared/api-error";
import { PDF_MAX_BYTES } from "@shared/limits";

export function jsonInput<Schema extends z.ZodType>(schema: Schema) {
  return validator("json", (value, c) => {
    const parsed = schema.safeParse(value);
    return parsed.success ? parsed.data : c.json(apiError("invalid_input"), 400);
  });
}

export const pdfForm = validator("form", (value, c) => {
  const pdf = value["pdf"];
  if (!(pdf instanceof File)) return c.json(apiError("invalid_input"), 400);
  if (pdf.type !== "application/pdf") return c.json(apiError("unsupported_file_type"), 415);
  if (pdf.size > PDF_MAX_BYTES) return c.json(apiError("file_too_large"), 413);
  return { pdf };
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
