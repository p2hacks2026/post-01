import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { readLastPresenterToken, saveLastPresenterToken } from "./last-presentation";

let items: Map<string, string>;

beforeEach(() => {
  items = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("発表を作っていないとき null を返す", () => {
  expect(readLastPresenterToken()).toBeNull();
});

test("2つ作ったとき後に作った発表のトークンを読む", () => {
  saveLastPresenterToken("first");
  saveLastPresenterToken("second");
  expect(readLastPresenterToken()).toBe("second");
});

test("localStorage が例外を投げるとき読むと null を返し、保存しても例外を投げない", () => {
  vi.stubGlobal("localStorage", {
    getItem: () => {
      throw new Error("SecurityError");
    },
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
  });
  expect(() => saveLastPresenterToken("token")).not.toThrow();
  expect(readLastPresenterToken()).toBeNull();
});
