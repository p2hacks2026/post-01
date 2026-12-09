import { expect, test } from "vitest";
import { isSubmitKey } from "./submit-key";

test("変換中でない Enter は送信のキーになる", () => {
  expect(isSubmitKey({ key: "Enter", isComposing: false, keyCode: 13 })).toBe(true);
});

test("日本語の変換を確定する Enter は送信のキーにならない", () => {
  expect(isSubmitKey({ key: "Enter", isComposing: true, keyCode: 13 })).toBe(false);
  expect(isSubmitKey({ key: "Enter", isComposing: false, keyCode: 229 })).toBe(false);
});

test("Enter 以外のキーは送信のキーにならない", () => {
  expect(isSubmitKey({ key: "a", isComposing: false, keyCode: 65 })).toBe(false);
});
