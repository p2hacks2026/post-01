import { exports } from "cloudflare:workers";
import { expect, test } from "vitest";

test("ルートのないパスのとき404で not_found を返す", async () => {
  const res = await exports.default.fetch("http://example.com/api/unknown");

  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "not_found" });
});

test("本文が JSON として読めないとき400で invalid_input を返す", async () => {
  const res = await exports.default.fetch("http://example.com/api/join/ABC123/exclamations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "invalid_input" });
});
