import { afterEach, expect, test, vi } from "vitest";
import { hasSeenCommentOnboarding, markCommentOnboardingSeen } from "./comment-onboarding";

function stubLocalStorage() {
  const items = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("記録する前は、見ていないものとして読む", () => {
  stubLocalStorage();
  expect(hasSeenCommentOnboarding()).toBe(false);
});

test("記録したあとは、見たものとして読む", () => {
  stubLocalStorage();
  markCommentOnboardingSeen();
  expect(hasSeenCommentOnboarding()).toBe(true);
});

test("localStorage が例外を投げるとき、読むと見ていないものとして返し、記録しても例外を投げない", () => {
  vi.stubGlobal("localStorage", {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("denied");
    },
  });
  expect(hasSeenCommentOnboarding()).toBe(false);
  expect(() => markCommentOnboardingSeen()).not.toThrow();
});
