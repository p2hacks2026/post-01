import { Hono } from "hono";
import { validator } from "hono/validator";
import * as z from "zod";
import { apiError } from "@shared/api-error";
import type { ExclamationList } from "@shared/exclamation";
import type {
  PresentationProgress,
  PresenterPresentation,
  PresenterSlide,
} from "@shared/presentation";
import type { PresenterTimer } from "@shared/timer";
import { withConnectionKind } from "../durable-objects/presentation";
import { createDb } from "../db";
import {
  findPresentationByPresenterToken,
  findPresentationWithScriptsByPresenterToken,
  saveScript,
} from "../db/presentations";
import { slideImageUrls } from "../slides";
import { stubPresentation, type StubPresentation } from "../stub";
import { jsonInput, pdfUpload, slideImagesForm } from "../validators";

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

const currentSlideSchema = z.object({ slideNumber: z.int().min(1) });
const scriptSchema = z.object({ script: z.string() });

export const presenter = new Hono<{ Bindings: Env }>()
  .get("/:presenterToken", async (c) => {
    const found = await findPresentationWithScriptsByPresenterToken(
      createDb(c.env.DB),
      c.req.param("presenterToken"),
    );
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { joinCode, pdfFilename, pageCount, scripts } = found;
    const { state, currentSlide } = await c.env.PRESENTATION.getByName(found.id).getProgress();
    const body: PresenterPresentation = {
      state,
      currentSlide,
      joinCode,
      pdfFilename,
      slides: slideImageUrls(joinCode, pageCount).map((slide, index) => ({
        ...slide,
        script: scripts[index + 1] ?? "",
      })),
    };
    return c.json(body, 200);
  })
  .post("/:presenterToken/start", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const presentation = stubPresentation("preparing");
    if (presentation.state !== "preparing") return c.json(apiError("invalid_state"), 409);
    const body: PresentationProgress = { state: "presenting", currentSlide: 1 };
    return c.json(body, 200);
  })
  .post("/:presenterToken/end", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const presentation = stubPresentation("presenting");
    if (presentation.state !== "presenting") return c.json(apiError("invalid_state"), 409);
    const body: PresentationProgress = { state: "ended", currentSlide: presentation.currentSlide };
    return c.json(body, 200);
  })
  .put("/:presenterToken/current-slide", jsonInput(currentSlideSchema), async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { slideNumber } = c.req.valid("json");
    const result = await c.env.PRESENTATION.getByName(found.id).switchSlide(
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
    const { state } = await c.env.PRESENTATION.getByName(found.id).getProgress();
    if (state !== "preparing") return c.json(apiError("invalid_state"), 409);
    if (slideNumber > found.pageCount) return c.json(apiError("slide_not_found"), 404);
    await saveScript(createDb(c.env.DB), found.id, slideNumber, c.req.valid("json").script);
    return c.body(null, 204);
  })
  .put("/:presenterToken/slides/:slideNumber/images", slideParam, slideImagesForm, async (c) => {
    const { presenterToken, slideNumber } = c.req.valid("param");
    const found = await find(c.env.DB, presenterToken);
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const presentation = stubPresentation();
    if (presentation.state !== "preparing") return c.json(apiError("invalid_state"), 409);
    if (slideNumber > presentation.slides.length) return c.json(apiError("slide_not_found"), 404);
    return c.body(null, 204);
  })
  .put("/:presenterToken/pdf", pdfUpload, async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const presentation = stubPresentation();
    if (presentation.state !== "preparing") return c.json(apiError("invalid_state"), 409);
    const body: { slides: PresenterSlide[] } = { slides: withScripts(presentation) };
    return c.json(body, 200);
  })
  .get("/:presenterToken/exclamations", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const body: ExclamationList = { exclamations: [], timeOrigin: null };
    return c.json(body, 200);
  })
  .get("/:presenterToken/timer", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const body: PresenterTimer = { timerStartedAt: null };
    return c.json(body, 200);
  })
  .post("/:presenterToken/timer/start", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const presentation = stubPresentation("presenting");
    if (presentation.state !== "presenting") return c.json(apiError("invalid_state"), 409);
    const body: PresenterTimer = { timerStartedAt: Date.now() };
    return c.json(body, 200);
  })
  .post("/:presenterToken/timer/reset", async (c) => {
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const presentation = stubPresentation("presenting");
    if (presentation.state !== "presenting") return c.json(apiError("invalid_state"), 409);
    const body: PresenterTimer = { timerStartedAt: null };
    return c.json(body, 200);
  })
  .get("/:presenterToken/ws", async (c) => {
    if (c.req.header("Upgrade")?.toLowerCase() !== "websocket") {
      return c.json(apiError("upgrade_required"), 426);
    }
    const found = await find(c.env.DB, c.req.param("presenterToken"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    return c.env.PRESENTATION.getByName(found.id).fetch(withConnectionKind(c.req.raw, "presenter"));
  });

function find(d1: D1Database, presenterToken: string) {
  return findPresentationByPresenterToken(createDb(d1), presenterToken);
}

function withScripts({ slides, scripts }: StubPresentation): PresenterSlide[] {
  return slides.map((slide, index) => ({ ...slide, script: scripts[index] ?? "" }));
}
