import { Hono } from "hono";
import { validator } from "hono/validator";
import * as z from "zod";
import { apiError } from "@shared/api-error";
import { blankToNull, newExclamationSchema, type Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KIND_IDS } from "@shared/exclamation-kinds";
import type { AudiencePresentation } from "@shared/presentation";
import { presentationStub, withConnectionKind } from "../durable-objects/presentation";
import { audienceId, currentAudienceId } from "../audience";
import { audienceExclamationList } from "../exclamation-list";
import { createDb, type Db } from "../db";
import { hasComment, insertExclamation, newExclamationId } from "../db/exclamations";
import {
  findPresentationByJoinCode,
  findPresentationWithNamesByJoinCode,
} from "../db/presentations";
import { addReaction, countReactions, type Reaction, removeReaction } from "../db/reactions";
import { slideImageUrls } from "../slides";
import { jsonInput } from "../validators";

const reactionParamSchema = z.object({
  joinCode: z.string(),
  exclamationId: z.string(),
  kind: z.enum(EXCLAMATION_KIND_IDS),
});

const reactionParam = validator("param", (value, c) => {
  const parsed = reactionParamSchema.safeParse(value);
  return parsed.success ? parsed.data : c.json(apiError("invalid_input"), 400);
});

export const join = new Hono<{ Bindings: Env }>()
  .get("/:joinCode", async (c) => {
    // 画面は「！」を送る前に必ず発表を引くので、ここで本人の ID を発行しておく
    audienceId(c);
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
    return c.json(await audienceExclamationList(c.env, found.id, audienceId(c)), 200);
  })
  .post("/:joinCode/exclamations", jsonInput(newExclamationSchema), async (c) => {
    const sentAt = Date.now();
    // 回数を本人ごとに数えるので、ID のない要求は受け付けない
    const sender = currentAudienceId(c);
    if (sender === null) return c.json(apiError("invalid_input"), 400);
    const db = createDb(c.env.DB);
    const found = await findPresentationByJoinCode(db, c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    const presentation = presentationStub(c.env, found.id);
    const { progress, limited } = await presentation.admitAudience(`exclamation:${sender}`, sentAt);
    const { state, currentSlide, maxShownSlide } = progress;
    // 発表中は currentSlide が必ずある
    if (state !== "presenting" || currentSlide === null) {
      return c.json(apiError("invalid_state"), 409);
    }
    if (limited) return c.json(apiError("too_many_requests"), 429);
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
  .put("/:joinCode/exclamations/:exclamationId/reactions/:kind", reactionParam, async (c) => {
    const sender = currentAudienceId(c);
    if (sender === null) return c.json(apiError("invalid_input"), 400);
    const error = await changeReaction(c.env, c.req.valid("param"), sender, addReaction);
    if (error === "invalid_state") return c.json(apiError(error), 409);
    if (error === "too_many_requests") return c.json(apiError(error), 429);
    if (error !== null) return c.json(apiError(error), 404);
    return c.body(null, 204);
  })
  .delete("/:joinCode/exclamations/:exclamationId/reactions/:kind", reactionParam, async (c) => {
    const sender = currentAudienceId(c);
    if (sender === null) return c.json(apiError("invalid_input"), 400);
    const error = await changeReaction(c.env, c.req.valid("param"), sender, removeReaction);
    if (error === "invalid_state") return c.json(apiError(error), 409);
    if (error === "too_many_requests") return c.json(apiError(error), 429);
    if (error !== null) return c.json(apiError(error), 404);
    return c.body(null, 204);
  })
  .get("/:joinCode/ws", async (c) => {
    if (c.req.header("Upgrade")?.toLowerCase() !== "websocket") {
      return c.json(apiError("upgrade_required"), 426);
    }
    const found = await findPresentationByJoinCode(createDb(c.env.DB), c.req.param("joinCode"));
    if (!found) return c.json(apiError("presentation_not_found"), 404);
    return presentationStub(c.env, found.id).fetch(withConnectionKind(c.req.raw, "join"));
  });

type ReactionTarget = Pick<Reaction, "exclamationId" | "kind"> & { joinCode: string };

// 付ける・外すで変わったときだけ、そのコメントの件数を配る
async function changeReaction(
  env: Env,
  { joinCode, exclamationId, kind }: ReactionTarget,
  audienceId: string,
  change: (db: Db, reaction: Reaction) => Promise<boolean>,
): Promise<
  "presentation_not_found" | "invalid_state" | "too_many_requests" | "comment_not_found" | null
> {
  const db = createDb(env.DB);
  const found = await findPresentationByJoinCode(db, joinCode);
  if (!found) return "presentation_not_found";
  const presentation = presentationStub(env, found.id);
  const { progress, limited } = await presentation.admitAudience(
    `reaction:${audienceId}`,
    Date.now(),
  );
  if (progress.state !== "presenting") return "invalid_state";
  if (limited) return "too_many_requests";
  if (!(await hasComment(db, found.id, exclamationId))) return "comment_not_found";
  if (!(await change(db, { presentationId: found.id, exclamationId, kind, audienceId }))) {
    return null;
  }
  const counts = await countReactions(db, found.id, exclamationId);
  await presentation.broadcast({ type: "exclamation_reactions_changed", exclamationId, counts }, [
    "presenter",
    "join",
  ]);
  return null;
}
