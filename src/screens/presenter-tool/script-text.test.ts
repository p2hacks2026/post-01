import { expect, test } from "vitest";
import { hasScriptText } from "./script-text";

test("台本が未定義・空文字・空白のみのときは空と判定する", () => {
  expect(hasScriptText(undefined)).toBe(false);
  expect(hasScriptText("")).toBe(false);
  expect(hasScriptText("   ")).toBe(false);
  expect(hasScriptText(" \u3000\n\t ")).toBe(false);
});

test("空白以外の文字を含む台本はありと判定する", () => {
  expect(hasScriptText("最初のスライドです")).toBe(true);
  expect(hasScriptText("\n  前後に空白がある台本  \n")).toBe(true);
});
