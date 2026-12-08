import { Hono } from "hono";
import type { CreatedPresentation } from "@shared/presentation";
import { createDb } from "../db";
import { createPresentation } from "../db/presentations";
import { pdfForm } from "../validators";

// PDF はまだ保存しない
export const presentations = new Hono<{ Bindings: Env }>().post("/", pdfForm, async (c) => {
  const { presenterToken, joinCode } = await createPresentation(createDb(c.env.DB));
  const body: CreatedPresentation = { presenterToken, joinCode };
  return c.json(body, 201);
});
