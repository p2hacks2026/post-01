import { Hono } from "hono";
import { apiError } from "@shared/api-error";
import type { ScreenPresentation } from "@shared/presentation";
import { withConnectionKind } from "../durable-objects/presentation";
import { createDb } from "../db";
import { findPresentationByJoinCode } from "../db/presentations";
import { stubPresentation } from "../stub";

export const screen = new Hono<{ Bindings: Env }>()
  .get("/:joinCode", async (c) => {
    const found = await findPresentationByJoinCode(createDb(c.env.DB), c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const { state, currentSlide, slides } = stubPresentation();
    const body: ScreenPresentation = { state, currentSlide, slides };
    return c.json(body, 200);
  })
  .get("/:joinCode/ws", async (c) => {
    if (c.req.header("Upgrade")?.toLowerCase() !== "websocket") {
      return c.json(apiError("upgrade_required"), 426);
    }
    const found = await findPresentationByJoinCode(createDb(c.env.DB), c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    return c.env.PRESENTATION.getByName(found.id).fetch(withConnectionKind(c.req.raw, "screen"));
  });
