import { expect, test } from "vitest";
import { joinCodeFromInput } from "./join-code-input";

test("小文字でも、ハイフンがなくても、参加リンクと同じ形の参加コードにする", () => {
  expect(joinCodeFromInput("abcdef")).toBe("ABC-DEF");
  expect(joinCodeFromInput("abc-def")).toBe("ABC-DEF");
  expect(joinCodeFromInput("ABCDEF")).toBe("ABC-DEF");
  expect(joinCodeFromInput("aBc-DeF")).toBe("ABC-DEF");
});

test("6文字でない入力と、参加コードに使わない文字を含む入力は通さない", () => {
  expect(joinCodeFromInput("")).toBeNull();
  expect(joinCodeFromInput("ABCDE")).toBeNull();
  expect(joinCodeFromInput("ABCDEFG")).toBeNull();
  expect(joinCodeFromInput("ABCDE0")).toBeNull();
  expect(joinCodeFromInput("ABCDEO")).toBeNull();
});
