import { Hono } from "hono";
import { createDb } from "../db";
import { findPresentationByJoinCode } from "../db/presentations";

export const presentations = new Hono<{ Bindings: Env }>().get("/:joinCode/ws", async (c) => {
  if (c.req.header("Upgrade")?.toLowerCase() !== "websocket")
    return c.text("Upgrade Required", 426);
  const presentation = await findPresentationByJoinCode(
    createDb(c.env.DB),
    c.req.param("joinCode"),
  );
  if (!presentation) return c.text("Not Found", 404);
  return c.env.PRESENTATION.getByName(presentation.id).fetch(c.req.raw);
});
