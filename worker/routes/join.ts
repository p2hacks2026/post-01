import { Hono } from "hono";
import { apiError } from "@shared/api-error";
import { blankToNull, newExclamationSchema, type Exclamation } from "@shared/exclamation";
import type { AudiencePresentation } from "@shared/presentation";
import { presentationStub, withConnectionKind } from "../durable-objects/presentation";
import { exclamationList } from "../exclamation-list";
import { createDb } from "../db";
import { insertExclamation, newExclamationId } from "../db/exclamations";
import {
  findPresentationByJoinCode,
  findPresentationWithNamesByJoinCode,
} from "../db/presentations";
import { slideImageUrls } from "../slides";
import { jsonInput } from "../validators";

export const join = new Hono<{ Bindings: Env }>()
  .get("/:joinCode", async (c) => {
    const found = await findPresentationWithNamesByJoinCode(
      createDb(c.env.DB),
      c.req.param("joinCode"),
    );
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { state, currentSlide, maxShownSlide, startedAt, endedAt } = await presentationStub(
      c.env,
      found.id,
    ).getProgress();
    const body: AudiencePresentation = {
      state,
      currentSlide,
      startedAt,
      endedAt,
      presentationName: found.presentationName,
      presenterName: found.presenterName,
      slides: slideImageUrls(found.joinCode, found.slidesVersion, found.pageCount),
      maxShownSlide,
    };
    return c.json(body, 200);
  })
  .get("/:joinCode/exclamations", async (c) => {
    const found = await findPresentationByJoinCode(createDb(c.env.DB), c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    return c.json(await exclamationList(c.env, found.id), 200);
  })
  .post("/:joinCode/exclamations", jsonInput(newExclamationSchema), async (c) => {
    const sentAt = Date.now();
    const db = createDb(c.env.DB);
    const found = await findPresentationByJoinCode(db, c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const presentation = presentationStub(c.env, found.id);
    const { state, currentSlide, maxShownSlide } = await presentation.getProgress();
    // 発表中は currentSlide が必ずある
    if (state !== "presenting" || currentSlide === null) {
      return c.json(apiError("invalid_state"), 409);
    }
    const { slideNumber, position, kind, text, username } = c.req.valid("json");
    // 出した中で最大のスライド番号はスライドの枚数を超えない
    if (slideNumber !== undefined && slideNumber > maxShownSlide) {
      return c.json(apiError("slide_not_found"), 404);
    }
    const exclamation: Exclamation = {
      id: newExclamationId(),
      slideNumber: slideNumber ?? currentSlide,
      position: position ?? null,
      kind,
      text: blankToNull(text),
      username: blankToNull(username),
      sentAt,
    };
    await insertExclamation(db, found.id, exclamation);
    await presentation.broadcast({ type: "exclamation_added", exclamation });
    const { id: exclamationId, text: comment } = exclamation;
    if (comment !== null) {
      c.executionCtx.waitUntil(
        presentation.addExclamationWords(found.id, { exclamationId, text: comment }),
      );
    }
    return c.json(exclamation, 201);
  })
  .get("/:joinCode/ws", async (c) => {
    if (c.req.header("Upgrade")?.toLowerCase() !== "websocket") {
      return c.json(apiError("upgrade_required"), 426);
    }
    const found = await findPresentationByJoinCode(createDb(c.env.DB), c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    return presentationStub(c.env, found.id).fetch(withConnectionKind(c.req.raw, "join"));
  });
