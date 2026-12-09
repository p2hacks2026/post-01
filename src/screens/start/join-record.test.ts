import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { readJoinRecord, saveJoinRecord } from "./join-record";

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

test("保存した記録を同じ参加リンクで読める", () => {
  saveJoinRecord("ABC123", { username: "うい" });
  expect(readJoinRecord("ABC123")).toEqual({ username: "うい" });
});

test("大文字と小文字、ハイフンの有無が違っても同じ発表の記録を読む", () => {
  saveJoinRecord("abc-123", { username: "うい" });
  expect(readJoinRecord("ABC123")).toEqual({ username: "うい" });
  expect(readJoinRecord("aBc123")).toEqual({ username: "うい" });
});

test("別の発表の記録は読まない", () => {
  saveJoinRecord("ABC123", { username: "うい" });
  expect(readJoinRecord("XYZ789")).toBeNull();
});

test("空のユーザーネームで参加したとき空の文字列の記録を読む", () => {
  saveJoinRecord("ABC123", { username: "" });
  expect(readJoinRecord("ABC123")).toEqual({ username: "" });
});

test("参加コードとして読めない文字列のとき保存せず null を返す", () => {
  saveJoinRecord("ABC12", { username: "うい" });
  expect(items.size).toBe(0);
  expect(readJoinRecord("ABC12")).toBeNull();
});

test("保存した中身が JSON として読めないとき null を返す", () => {
  saveJoinRecord("ABC123", { username: "うい" });
  for (const key of items.keys()) items.set(key, "{");
  expect(readJoinRecord("ABC123")).toBeNull();
});

test("保存した中身にユーザーネームの文字列がないとき null を返す", () => {
  saveJoinRecord("ABC123", { username: "うい" });
  const [key] = items.keys();
  for (const value of ["null", "{}", '{"username":1}', '"うい"']) {
    items.set(key!, value);
    expect(readJoinRecord("ABC123")).toBeNull();
  }
});

test("localStorage が例外を投げるとき読むと null を返し、保存しても例外を投げない", () => {
  vi.stubGlobal("localStorage", {
    getItem: () => {
      throw new DOMException("denied", "SecurityError");
    },
    setItem: () => {
      throw new DOMException("full", "QuotaExceededError");
    },
  });
  expect(() => saveJoinRecord("ABC123", { username: "うい" })).not.toThrow();
  expect(readJoinRecord("ABC123")).toBeNull();
});
