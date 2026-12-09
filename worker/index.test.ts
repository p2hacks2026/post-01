import { env, exports } from "cloudflare:workers";
import { expect, test, vi } from "vitest";
import app from "./index";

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

test("D1 の読み出しが失敗したとき500で internal_error を返す", async () => {
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const DB = {
    prepare() {
      throw new Error("D1 unavailable");
    },
  } as unknown as D1Database;

  const res = await app.request("/api/join/ABC123", {}, { ...env, DB });

  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: "internal_error" });
  expect(consoleError).toHaveBeenCalledOnce();
  consoleError.mockRestore();
});
