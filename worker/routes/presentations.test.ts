import { exports } from "cloudflare:workers";
import { expect, test } from "vitest";
import type { ServerMessage } from "../../shared/messages";

const url = "http://example.com/api/presentations/test/ws";

test("Upgrade ヘッダーがないとき426を返す", async () => {
  const res = await exports.default.fetch(url);
  expect(res.status).toBe(426);
});

test("接続したとき connected のメッセージが届く", async () => {
  const res = await exports.default.fetch(url, { headers: { Upgrade: "websocket" } });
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
});
