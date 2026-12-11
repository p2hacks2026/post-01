import { Hono } from "hono";
import { validator } from "hono/validator";
import * as z from "zod";
import { apiError } from "@shared/api-error";
import type { PresentationProgress, PresenterPresentation } from "@shared/presentation";
import type { PresenterTimer } from "@shared/timer";
import { presentationStub, withConnectionKind } from "../durable-objects/presentation";
import { exclamationList } from "../exclamation-list";
import { createDb } from "../db";
import { hasExclamation } from "../db/exclamations";
import {
  completeSlides,
  findPresentationByPresenterToken,
  findPresentationForImportByPresenterToken,
  findPresentationWithScriptsByPresenterToken,
  finishReplacingPdf,
  newSlidesVersion,
  saveNames,
  saveScript,
  startReplacingPdf,
} from "../db/presentations";
import {
  hasAllSlideImages,
  pdfKey,
  slideImageKey,
  type SlideImageFile,
  slideImageUrls,
} from "../slides";
import { jsonInput, pdfUpload, SLIDE_IMAGES_BODY_MAX_BYTES, slideImagesForm } from "../validators";

const slideParamSchema = z.object({
  presenterToken: z.string(),
  slideNumber: z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number),
});

const slideParam = validator("param", (value, c) => {
  const parsed = slideParamSchema.safeParse(value);
  return parsed.success ? parsed.data : c.json(apiError("slide_not_found"), 404);
});

// フォームは本文を全部読んでから検証するので、読む前に大きさを確かめる
const slideImagesParam = validator("param", (value, c) => {
  const parsed = slideParamSchema.safeParse(value);
  if (!parsed.success) return c.json(apiError("slide_not_found"), 404);
  const length = Number(c.req.header("Content-Length"));
  if (!Number.isInteger(length) || length <= 0) return c.json(apiError("invalid_input"), 400);
  if (length > SLIDE_IMAGES_BODY_MAX_BYTES) return c.json(apiError("file_too_large"), 413);
  return parsed.data;
});

const currentSlideSchema = z.object({ slideNumber: z.int().min(1) });
const scriptSchema = z.object({ script: z.string() });
const namesSchema = z.object({ presentationName: z.string().min(1), presenterName: z.string() });

export const presenter = new Hono<{ Bindings: Env }>()
  .get("/:presenterToken", async (c) => {
    const found = await findPresentationWithScriptsByPresenterToken(
      createDb(c.env.DB),
      c.req.param("presenterToken"),
    );
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { joinCode, presentationName, presenterName, pageCount, slidesVersion, scripts } = found;
    const [{ state, currentSlide, startedAt, endedAt }, hasExclamations] = await Promise.all([
      presentationStub(c.env, found.id).getProgress(),
      hasExclamation(createDb(c.env.DB), found.id),
    ]);
    const body: PresenterPresentation = {
      state,
      currentSlide,
      startedAt,
      endedAt,
      hasExclamations,
      joinCode,
      presentationName,
      presenterName,
      slides: slideImageUrls(joinCode, slidesVersion, pageCount).map((slide, index) => ({
        ...slide,
        script: scripts[index + 1] ?? "",
      })),
    };
    return c.json(body, 200);
  })
  .post("/:presenterToken/start", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const result = await presentationStub(c.env, found.id).start();
    if (!result.ok) return c.json(apiError(result.error), 409);
    const body: PresentationProgress = result.progress;
    return c.json(body, 200);
  })
  .post("/:presenterToken/end", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const result = await presentationStub(c.env, found.id).end();
    if (!result.ok) return c.json(apiError(result.error), 409);
    const body: PresentationProgress = result.progress;
    return c.json(body, 200);
  })
  .post("/:presenterToken/prepare", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const result = await presentationStub(c.env, found.id).prepare();
    if (!result.ok) return c.json(apiError(result.error), 409);
    const body: PresentationProgress = result.progress;
    return c.json(body, 200);
  })
  .post("/:presenterToken/resume", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const result = await presentationStub(c.env, found.id).resume();
    if (!result.ok) return c.json(apiError(result.error), 409);
    const body: PresentationProgress = result.progress;
    return c.json(body, 200);
  })
  .put("/:presenterToken/current-slide", jsonInput(currentSlideSchema), async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { slideNumber } = c.req.valid("json");
    const result = await presentationStub(c.env, found.id).switchSlide(
      slideNumber,
      found.pageCount,
    );
    if (!result.ok) {
      if (result.error === "invalid_state") return c.json(apiError("invalid_state"), 409);
      return c.json(apiError("slide_not_found"), 404);
    }
    return c.json({ currentSlide: slideNumber }, 200);
  })
  .put("/:presenterToken/scripts/:slideNumber", slideParam, jsonInput(scriptSchema), async (c) => {
    const { presenterToken, slideNumber } = c.req.valid("param");
    const found = await find(c.env.DB, presenterToken);
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { state } = await presentationStub(c.env, found.id).getProgress();
    if (state !== "preparing") return c.json(apiError("invalid_state"), 409);
    if (slideNumber > found.pageCount) return c.json(apiError("slide_not_found"), 404);
    await saveScript(createDb(c.env.DB), found.id, slideNumber, c.req.valid("json").script);
    return c.body(null, 204);
  })
  .put("/:presenterToken/names", jsonInput(namesSchema), async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { state } = await presentationStub(c.env, found.id).getProgress();
    if (state !== "preparing") return c.json(apiError("invalid_state"), 409);
    await saveNames(createDb(c.env.DB), found.id, c.req.valid("json"));
    return c.body(null, 204);
  })
  .put(
    "/:presenterToken/slides/:slideNumber/images",
    slideImagesParam,
    slideImagesForm,
    async (c) => {
      const { presenterToken, slideNumber } = c.req.valid("param");
      const found = await findPresentationForImportByPresenterToken(
        createDb(c.env.DB),
        presenterToken,
      );
      if (!found) return c.json(apiError("presentation_not_found"), 404);
      const target = importTarget(found);
      if (!target) return c.json(apiError("invalid_state"), 409);
      if (slideNumber > target.pageCount) return c.json(apiError("slide_not_found"), 404);
      const { thumbnail, image } = c.req.valid("form");
      const httpMetadata = { contentType: "image/webp" };
      const key = (file: SlideImageFile) =>
        slideImageKey(found.joinCode, target.slidesVersion, slideNumber, file);
      await Promise.all([
        c.env.BUCKET.put(key("thumbnail.webp"), thumbnail, { httpMetadata }),
        c.env.BUCKET.put(key("image.webp"), image, { httpMetadata }),
      ]);
      return c.body(null, 204);
    },
  )
  .post("/:presenterToken/slides/complete", async (c) => {
    const db = createDb(c.env.DB);
    const found = await findPresentationForImportByPresenterToken(
      db,
      c.req.param("presenterToken"),
    );
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    // 画像がそろったあとで入れ直していなければ、何もしない
    const target = importTarget(found);
    if (!target) return c.body(null, 204);
    const { slidesVersion, pageCount } = target;
    if (!(await hasAllSlideImages(c.env.BUCKET, found.joinCode, slidesVersion, pageCount))) {
      return c.json(apiError("invalid_state"), 409);
    }
    if (found.slidesCompletedAt === null) {
      await completeSlides(db, found.id);
      return c.body(null, 204);
    }
    // 確かめている間に別の PDF で入れ直していたら、切り替えない
    if (!(await finishReplacingPdf(db, found.id, slidesVersion))) {
      return c.json(apiError("invalid_state"), 409);
    }
    const stub = presentationStub(c.env, found.id);
    await stub.fitSlides(pageCount);
    await stub.broadcast({ type: "slides_changed" });
    return c.body(null, 204);
  })
  .put("/:presenterToken/pdf", pdfUpload, async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { state } = await presentationStub(c.env, found.id).getProgress();
    if (state !== "preparing") return c.json(apiError("invalid_state"), 409);
    // 届いた「！」はスライドの番号と位置で持つので、スライドを替えると合わなくなる
    if (await hasExclamation(createDb(c.env.DB), found.id)) {
      return c.json(apiError("invalid_state"), 409);
    }
    // 発表名は変えないので、ファイル名は使わない
    const { pageCount } = c.req.valid("query");
    const slidesVersion = newSlidesVersion();
    await c.env.BUCKET.put(pdfKey(found.id, slidesVersion), c.req.raw.body, {
      httpMetadata: { contentType: "application/pdf" },
    });
    await startReplacingPdf(createDb(c.env.DB), found.id, { slidesVersion, pageCount });
    return c.body(null, 204);
  })
  .get("/:presenterToken/exclamations", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    return c.json(await exclamationList(c.env, found.id), 200);
  })
  .get("/:presenterToken/timer", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { timerStartedAt } = await presentationStub(c.env, found.id).getProgress();
    const body: PresenterTimer = { timerStartedAt };
    return c.json(body, 200);
  })
  .post("/:presenterToken/timer/start", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const now = Date.now();
    const result = await presentationStub(c.env, found.id).startTimer(now);
    if (!result.ok) return c.json(apiError(result.error), 409);
    const body: PresenterTimer = { timerStartedAt: now };
    return c.json(body, 200);
  })
  .post("/:presenterToken/timer/reset", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const result = await presentationStub(c.env, found.id).resetTimer();
    if (!result.ok) return c.json(apiError(result.error), 409);
    const body: PresenterTimer = { timerStartedAt: null };
    return c.json(body, 200);
  })
  .get("/:presenterToken/ws", async (c) => {
    if (c.req.header("Upgrade")?.toLowerCase() !== "websocket") {
      return c.json(apiError("upgrade_required"), 426);
    }
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    return presentationStub(c.env, found.id).fetch(withConnectionKind(c.req.raw, "presenter"));
  });

function find(d1: D1Database, presenterToken: string) {
  return findPresentationByPresenterToken(createDb(d1), presenterToken);
}

type ImportingPresentation = NonNullable<
  Awaited<ReturnType<typeof findPresentationForImportByPresenterToken>>
>;

// 画像を置くバージョンとページ数。そろう前は今のバージョン、入れ直している間は入れ直しているバージョン
function importTarget(found: ImportingPresentation) {
  if (found.slidesCompletedAt === null) {
    return { slidesVersion: found.slidesVersion, pageCount: found.pageCount };
  }
  if (found.pendingSlidesVersion === null || found.pendingPageCount === null) return undefined;
  return { slidesVersion: found.pendingSlidesVersion, pageCount: found.pendingPageCount };
}
