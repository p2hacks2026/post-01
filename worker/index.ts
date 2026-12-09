import { Hono } from "hono";
import type { ApplyGlobalResponse } from "hono/client";
import { HTTPException } from "hono/http-exception";
import { apiError, type ApiError } from "@shared/api-error";
import { health } from "./routes/health";
import { join } from "./routes/join";
import { presentations } from "./routes/presentations";
import { presenter } from "./routes/presenter";
import { screen } from "./routes/screen";
import { slideImages } from "./routes/slide-images";

export { Presentation } from "./durable-objects/presentation";

const app = new Hono<{ Bindings: Env }>()
  .basePath("/api")
  .get("/hello", (c) => c.json({ message: "Hello World" }, 200))
  .route("/health", health)
  .route("/presentations", presentations)
  .route("/presenter", presenter)
  .route("/screen", screen)
  .route("/join", join)
  .route("/slide-images", slideImages);

app.notFound((c) => c.json(apiError("not_found"), 404));

app.onError((error, c) => {
  if (error instanceof HTTPException && error.status === 400) {
    return c.json(apiError("invalid_input"), 400);
  }
  console.error(error);
  return c.json(apiError("internal_error"), 500);
});

// onError の応答はルートの型に入らないので、ここで全ルートに足す
export type AppType = ApplyGlobalResponse<
  typeof app,
  { 500: { json: ApiError<"internal_error"> } }
>;

export default app;
