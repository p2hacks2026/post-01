import { listDurableObjectIds } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import type { ServerMessage } from "@shared/messages";
import { createDb } from "../db";
import { createPresentation } from "../db/presentations";

const wsUrl = (joinCode: string) => `http://example.com/api/presentations/${joinCode}/ws`;
const upgrade = { headers: { Upgrade: "websocket" } };

test("Upgrade ヘッダーがないとき426を返す", async () => {
  const res = await exports.default.fetch(wsUrl("ABC123"));
  expect(res.status).toBe(426);
});

test("発表のない文字列のとき404を返して Durable Object を作らない", async () => {
  const res = await exports.default.fetch(wsUrl("ABC123"), upgrade);

  expect(res.status).toBe(404);
  expect(await listDurableObjectIds(env.PRESENTATION)).toHaveLength(0);
});

test("発表者用の文字列でつなごうとしたとき404を返す", async () => {
  const { presenterToken } = await createPresentation(createDb(env.DB));

  const res = await exports.default.fetch(wsUrl(presenterToken), upgrade);
  expect(res.status).toBe(404);
});

test("参加リンクの文字列でつないだとき発表の ID を名前にした Durable Object から connected のメッセージが届く", async () => {
  const { id, joinCode } = await createPresentation(createDb(env.DB));

  const res = await exports.default.fetch(wsUrl(joinCode.toLowerCase()), upgrade);
  expect(res.status).toBe(101);

  const ws = res.webSocket;
  if (!ws) throw new Error("webSocket not found");
  const message = new Promise<ServerMessage>((resolve) => {
    ws.addEventListener("message", (event) => resolve(JSON.parse(event.data as string)), {
      once: true,
    });
  });
  ws.accept();

  expect(await message).toEqual({ type: "connected" });
  ws.close(1000);

  const ids = await listDurableObjectIds(env.PRESENTATION);
  expect(ids.map((objectId) => objectId.toString())).toEqual([
    env.PRESENTATION.idFromName(id).toString(),
  ]);
});
