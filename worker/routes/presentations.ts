import { Hono } from "hono";

export const presentations = new Hono<{ Bindings: Env }>().get("/:id/ws", async (c) => {
  if (c.req.header("Upgrade") !== "websocket") return c.text("Upgrade Required", 426);
  return c.env.PRESENTATION.getByName(c.req.param("id")).fetch(c.req.raw);
});
