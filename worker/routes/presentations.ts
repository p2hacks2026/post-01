import { Hono } from "hono";
import type { CreatedPresentation } from "@shared/presentation";
import { createDb } from "../db";
import { createPresentation, newPresentationId } from "../db/presentations";
import { pdfUpload } from "../validators";

export const presentations = new Hono<{ Bindings: Env }>().post("/", pdfUpload, async (c) => {
  const { filename, pageCount } = c.req.valid("query");
  const id = newPresentationId();
  const key = `pdfs/${id}.pdf`;

  await c.env.BUCKET.put(key, c.req.raw.body, {
    httpMetadata: { contentType: "application/pdf" },
  });

  // 発表の行を作れなかったら PDF だけを残さない
  const created = await createPresentation(createDb(c.env.DB), {
    id,
    presentationName: withoutPdfExtension(filename),
    pageCount,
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

// 拡張子だけのファイル名は、発表名が空にならないようにそのまま使う
function withoutPdfExtension(filename: string) {
  return filename.replace(/(?<=.)\.pdf$/i, "");
}
