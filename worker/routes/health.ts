import { Hono } from "hono";
import { createDb } from "../db";
import { presentations } from "../db/schema";

export const health = new Hono<{ Bindings: Env }>().get("/", async (c) => {
  await createDb(c.env.DB).select({ id: presentations.id }).from(presentations).limit(1);
  await c.env.BUCKET.head("health");
  return c.json({ d1: "ok", r2: "ok" });
});
