import { afterEach, expect, test, vi } from "vitest";
import { joinUrl } from "./join-url";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("参加コードを整え、開いているページのオリジンの参加リンクにする", () => {
  vi.stubGlobal("location", { origin: "https://example.com" });

  expect(joinUrl("abc123")).toBe("https://example.com/join/ABC-123");
});
