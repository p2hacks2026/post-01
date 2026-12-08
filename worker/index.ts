import { Hono } from "hono";

const app = new Hono<{ Bindings: Env }>()
  .basePath("/api")
  .get("/hello", (c) => c.json({ message: "Hello World" }));

export type AppType = typeof app;

export default app;
