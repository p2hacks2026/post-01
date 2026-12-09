import { Hono } from "hono";
import { apiError } from "@shared/api-error";
import {
  blankToNull,
  newExclamationSchema,
  type Exclamation,
  type ExclamationList,
} from "@shared/exclamation";
import type { AudiencePresentation } from "@shared/presentation";
import { withConnectionKind } from "../durable-objects/presentation";
import { createDb } from "../db";
import { findPresentationByJoinCode } from "../db/presentations";
import { slideImageUrls } from "../slides";
import { stubPresentation } from "../stub";
import { jsonInput } from "../validators";

export const join = new Hono<{ Bindings: Env }>()
  .get("/:joinCode", async (c) => {
    const found = await findPresentationByJoinCode(createDb(c.env.DB), c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { state, currentSlide, maxShownSlide } = await c.env.PRESENTATION.getByName(
      found.id,
    ).getProgress();
    const body: AudiencePresentation = {
      state,
      currentSlide,
      slides: slideImageUrls(found.joinCode, found.pageCount),
      maxShownSlide,
    };
    return c.json(body, 200);
  })
  .get("/:joinCode/exclamations", async (c) => {
    const found = await findPresentationByJoinCode(createDb(c.env.DB), c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const body: ExclamationList = { exclamations: [], timeOrigin: null };
    return c.json(body, 200);
  })
  .post("/:joinCode/exclamations", jsonInput(newExclamationSchema), async (c) => {
    const found = await findPresentationByJoinCode(createDb(c.env.DB), c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const presentation = stubPresentation("presenting");
    if (presentation.state !== "presenting") return c.json(apiError("invalid_state"), 409);
    const { slideNumber, position, kind, text, username } = c.req.valid("json");
    if (slideNumber > presentation.slides.length) return c.json(apiError("slide_not_found"), 404);
    const body: Exclamation = {
      id: crypto.randomUUID(),
      slideNumber,
      position,
      kind,
      text: blankToNull(text),
      username: blankToNull(username),
      sentAt: Date.now(),
    };
    return c.json(body, 201);
  })
  .get("/:joinCode/ws", async (c) => {
    if (c.req.header("Upgrade")?.toLowerCase() !== "websocket") {
      return c.json(apiError("upgrade_required"), 426);
    }
    const found = await findPresentationByJoinCode(createDb(c.env.DB), c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    return c.env.PRESENTATION.getByName(found.id).fetch(withConnectionKind(c.req.raw, "join"));
  });
