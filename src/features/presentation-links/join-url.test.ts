import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { joinUrl } from "./join-url";

beforeEach(() => {
  vi.stubGlobal("location", { origin: "https://example.com" });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("参加コードを3文字ずつハイフンでつなぎ、開いているページのオリジンの参加リンクにする", () => {
  expect(joinUrl("ABC123")).toBe("https://example.com/join/ABC-123");
});

test("小文字やハイフン入りで渡された参加コードも、同じ参加リンクにする", () => {
  expect(joinUrl("abc123")).toBe("https://example.com/join/ABC-123");
  expect(joinUrl("abc-123")).toBe("https://example.com/join/ABC-123");
});

test("参加コードの形でない文字列は、大文字にせずにそのまま参加リンクにする", () => {
  expect(joinUrl("abc")).toBe("https://example.com/join/abc");
});
