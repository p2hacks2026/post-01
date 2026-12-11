import { expect, test } from "vitest";
import { pressesKeyboardFocusedButton, slideNumberAfter, slideStepOf } from "./slide-keys";

const plain = {
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  isComposing: false,
};

const NEXT_KEYS = ["ArrowRight", "ArrowDown", " ", "Enter", "PageDown"];
const PREVIOUS_KEYS = ["ArrowLeft", "ArrowUp", "PageUp"];

test("発表者ツール画面は、次と前のキーに加えて Home で最初、End で最後のスライドへの切り替えになる", () => {
  for (const key of NEXT_KEYS) expect(slideStepOf({ ...plain, key }, "presenterTool")).toBe("next");
  for (const key of PREVIOUS_KEYS) {
    expect(slideStepOf({ ...plain, key }, "presenterTool")).toBe("previous");
  }
  expect(slideStepOf({ ...plain, key: "Home" }, "presenterTool")).toBe("first");
  expect(slideStepOf({ ...plain, key: "End" }, "presenterTool")).toBe("last");
});

test("発表画面に映る画面は、次と前のキーだけを向きにし、Home と End は向きにしない", () => {
  for (const key of NEXT_KEYS) expect(slideStepOf({ ...plain, key }, "projection")).toBe("next");
  for (const key of PREVIOUS_KEYS) {
    expect(slideStepOf({ ...plain, key }, "projection")).toBe("previous");
  }
  expect(slideStepOf({ ...plain, key: "Home" }, "projection")).toBeNull();
  expect(slideStepOf({ ...plain, key: "End" }, "projection")).toBeNull();
});

test("コメント画面は ← で前、→ と Space で次になり、ほかのキーは向きにしない", () => {
  expect(slideStepOf({ ...plain, key: "ArrowLeft" }, "comment")).toBe("previous");
  expect(slideStepOf({ ...plain, key: "ArrowRight" }, "comment")).toBe("next");
  expect(slideStepOf({ ...plain, key: " " }, "comment")).toBe("next");
  for (const key of ["Enter", "ArrowDown", "PageDown", "ArrowUp", "PageUp", "Home", "End"]) {
    expect(slideStepOf({ ...plain, key }, "comment")).toBeNull();
  }
});

test("キーボードでフォーカスを移したボタンを押させるキーは、発表者ツール画面の Enter だけ", () => {
  expect(pressesKeyboardFocusedButton("Enter", "presenterTool")).toBe(true);
  for (const key of [" ", "ArrowRight", "ArrowDown", "PageDown", "Home", "End"]) {
    expect(pressesKeyboardFocusedButton(key, "presenterTool")).toBe(false);
  }
  expect(pressesKeyboardFocusedButton("Enter", "projection")).toBe(false);
  expect(pressesKeyboardFocusedButton("Enter", "comment")).toBe(false);
});

test("ほかのキーは切り替えにならない", () => {
  for (const key of ["f", "Escape", "Tab", "constructor", "toString"]) {
    expect(slideStepOf({ ...plain, key }, "presenterTool")).toBeNull();
  }
});

test("修飾キーを押しているときと、日本語の変換中は切り替えにならない", () => {
  for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey", "isComposing"] as const) {
    for (const key of ["ArrowRight", "Enter", "Home"]) {
      expect(slideStepOf({ ...plain, key, [modifier]: true }, "presenterTool")).toBeNull();
    }
  }
});

test("途中のスライドからは、前後と最初と最後のスライドの番号になる", () => {
  expect(slideNumberAfter("previous", 5, 16)).toBe(4);
  expect(slideNumberAfter("next", 5, 16)).toBe(6);
  expect(slideNumberAfter("first", 5, 16)).toBe(1);
  expect(slideNumberAfter("last", 5, 16)).toBe(16);
});

test("最初のスライドで前と最初、最後のスライドで次と最後に切り替えようとしても、切り替えない", () => {
  expect(slideNumberAfter("previous", 1, 16)).toBeNull();
  expect(slideNumberAfter("first", 1, 16)).toBeNull();
  expect(slideNumberAfter("next", 16, 16)).toBeNull();
  expect(slideNumberAfter("last", 16, 16)).toBeNull();
  expect(slideNumberAfter("next", 1, 16)).toBe(2);
  expect(slideNumberAfter("previous", 16, 16)).toBe(15);
});

test("1枚だけのときは、どの切り替えでも切り替えない", () => {
  for (const step of ["previous", "next", "first", "last"] as const) {
    expect(slideNumberAfter(step, 1, 1)).toBeNull();
  }
});
