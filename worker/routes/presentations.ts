import { Hono } from "hono";
import type { CreatedPresentation } from "@shared/presentation";
import { presentationNameFromFilename } from "@shared/presentation-name";
import { createDb } from "../db";
import { createPresentation, newPresentationId, newSlidesVersion } from "../db/presentations";
import { pdfKey } from "../slides";
import { pdfUpload } from "../validators";

export const presentations = new Hono<{ Bindings: Env }>().post("/", pdfUpload, async (c) => {
  const { filename, pageCount } = c.req.valid("query");
  const id = newPresentationId();
  const slidesVersion = newSlidesVersion();
  const key = pdfKey(id, slidesVersion);

  await c.env.BUCKET.put(key, c.req.raw.body, {
    httpMetadata: { contentType: "application/pdf" },
  });

  // 発表の行を作れなかったら PDF だけを残さない
  const created = await createPresentation(createDb(c.env.DB), {
    id,
    presentationName: presentationNameFromFilename(filename),
    pageCount,
    slidesVersion,
  }).catch(async (error: unknown) => {
    await c.env.BUCKET.delete(key).catch((deleteError: unknown) => console.error(deleteError));
    throw error;
  });

  const body: CreatedPresentation = {
    presenterToken: created.presenterToken,
    joinCode: created.joinCode,
  };
  return c.json(body, 201);
});
