import { Hono } from "hono";
import { presentations } from "./routes/presentations";

export { Presentation } from "./durable-objects/presentation";

const app = new Hono<{ Bindings: Env }>()
  .basePath("/api")
  .get("/hello", (c) => c.json({ message: "Hello World" }))
  .route("/presentations", presentations);

export type AppType = typeof app;

export default app;
