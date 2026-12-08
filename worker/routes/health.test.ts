import { exports } from "cloudflare:workers";
import { expect, test } from "vitest";

test("D1 と R2 につながるとき /api/health が ok を返す", async () => {
  const res = await exports.default.fetch("http://example.com/api/health");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ d1: "ok", r2: "ok" });
});
