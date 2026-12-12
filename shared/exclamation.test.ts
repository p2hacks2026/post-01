import { expect, test } from "vitest";
import { blankToNull, GUEST_NAME, newExclamationSchema, usernameOrGuest } from "./exclamation";
import { EXCLAMATION_TEXT_MAX_LENGTH, USERNAME_MAX_LENGTH } from "./limits";

const base = { slideNumber: 1, position: { x: 0, y: 1 }, kind: "wa" };
const accepts = (input: unknown) => newExclamationSchema.safeParse(input).success;

test("位置が0と1で文章とユーザーネームがないとき受け付ける", () => {
  expect(accepts(base)).toBe(true);
});

test("位置が0より小さいとき受け付けない", () => {
  expect(accepts({ ...base, position: { x: -0.01, y: 0 } })).toBe(false);
});

test("位置が1より大きいとき受け付けない", () => {
  expect(accepts({ ...base, position: { x: 0, y: 1.01 } })).toBe(false);
});

test("スライド番号が0のとき受け付けない", () => {
  expect(accepts({ ...base, slideNumber: 0 })).toBe(false);
});

test("定義にない種類のとき受け付けない", () => {
  expect(accepts({ ...base, kind: "unknown" })).toBe(false);
});

test("文章が上限ちょうどのとき受け付ける", () => {
  expect(accepts({ ...base, text: "あ".repeat(EXCLAMATION_TEXT_MAX_LENGTH) })).toBe(true);
});

test("文章が上限を1字超えたとき受け付けない", () => {
  expect(accepts({ ...base, text: "あ".repeat(EXCLAMATION_TEXT_MAX_LENGTH + 1) })).toBe(false);
});

test("文章が改行を含むとき受け付けない", () => {
  expect(accepts({ ...base, text: "1行目\n2行目" })).toBe(false);
});

test("ユーザーネームが上限ちょうどのとき受け付ける", () => {
  expect(accepts({ ...base, username: "あ".repeat(USERNAME_MAX_LENGTH) })).toBe(true);
});

test("ユーザーネームが上限を1字超えたとき受け付けない", () => {
  expect(accepts({ ...base, username: "あ".repeat(USERNAME_MAX_LENGTH + 1) })).toBe(false);
});

test("値がないとき null にする", () => {
  expect(blankToNull(undefined)).toBeNull();
});

test("空の文字列のとき null にする", () => {
  expect(blankToNull("")).toBeNull();
});

test("半角と全角の空白だけのとき null にする", () => {
  expect(blankToNull(" \u3000\t")).toBeNull();
});

test("前後に空白のある文章のとき空白を削らずに返す", () => {
  expect(blankToNull(" あ ")).toBe(" あ ");
});

test("ユーザーネームがないときゲストと返す", () => {
  expect(usernameOrGuest(null)).toBe(GUEST_NAME);
});

test("ユーザーネームがあるときそのまま返す", () => {
  expect(usernameOrGuest("たろう")).toBe("たろう");
});
