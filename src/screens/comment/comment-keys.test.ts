import { EXCLAMATION_KINDS } from "@shared/exclamation-kinds";
import { expect, test } from "vitest";
import {
  commentKeyAction,
  kindIdAt,
  stepKindId,
  type CommentKeyContext,
  type CommentKeyEvent,
} from "./comment-keys";

function keyEvent(key: string, overrides: Partial<CommentKeyEvent> = {}): CommentKeyEvent {
  return {
    key,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    isComposing: false,
    keyCode: 0,
    ...overrides,
  };
}

const outsideInput: CommentKeyContext = { inputFocused: false };
const inInput: CommentKeyContext = { inputFocused: true };

test("入力欄外で 1〜6 を押したとき、対応する種類の選択のみになる", () => {
  for (let index = 0; index < 6; index++) {
    const key = String(index + 1);
    expect(commentKeyAction(keyEvent(key), outsideInput)).toEqual({
      type: "selectKind",
      kindIndex: index,
    });
  }
});

test("入力欄外で 1〜6 以外の数字を押したとき、入力を始めず何もしない", () => {
  for (const key of ["0", "7", "8", "9"]) {
    expect(commentKeyAction(keyEvent(key), outsideInput)).toBeNull();
  }
});

test("入力欄外で数字以外の文字キーを押したとき、入力欄へフォーカスを移して入力開始になる", () => {
  for (const event of [
    keyEvent("a"),
    keyEvent("A", { shiftKey: true }),
    keyEvent("!", { shiftKey: true }),
    keyEvent("あ"),
    keyEvent("Process", { keyCode: 229 }),
  ]) {
    expect(commentKeyAction(event, outsideInput)).toEqual({ type: "focusInputAndType" });
  }
});

test("入力欄外で ← と → を押したとき、種類の循環切替になる", () => {
  expect(commentKeyAction(keyEvent("ArrowLeft"), outsideInput)).toEqual({
    type: "stepKind",
    delta: -1,
  });
  expect(commentKeyAction(keyEvent("ArrowRight"), outsideInput)).toEqual({
    type: "stepKind",
    delta: 1,
  });
});

test("入力欄外で ↑ と ↓ を押したとき、前後のスライド移動の判定になる", () => {
  expect(commentKeyAction(keyEvent("ArrowUp"), outsideInput)).toEqual({
    type: "stepSlide",
    direction: "previous",
  });
  expect(commentKeyAction(keyEvent("ArrowDown"), outsideInput)).toEqual({
    type: "stepSlide",
    direction: "next",
  });
});

test("入力欄外で Enter を押したとき、キーボードでフォーカスしたボタン上ならボタンに任せ、それ以外は送信になる", () => {
  expect(commentKeyAction(keyEvent("Enter"), outsideInput)).toEqual({ type: "submit" });
  expect(commentKeyAction(keyEvent("Enter"), { ...outsideInput, onButton: true })).toBeNull();
});

test("入力欄外で特殊キーやスペース、修飾キー付きのキーを押したとき、何もしない", () => {
  for (const key of [" ", "Tab", "Escape", "Backspace", "Shift", "Home", "End", "F5"]) {
    expect(commentKeyAction(keyEvent(key), outsideInput)).toBeNull();
  }
  for (const modifier of ["altKey", "ctrlKey", "metaKey"] as const) {
    for (const key of ["1", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "a"]) {
      expect(commentKeyAction(keyEvent(key, { [modifier]: true }), outsideInput)).toBeNull();
    }
  }
  for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"]) {
    expect(commentKeyAction(keyEvent(key, { shiftKey: true }), outsideInput)).toBeNull();
  }
});

test("入力欄にフォーカスがあるとき、Enter は送信、Esc はフォーカス解除になり、ほかのキーは文字入力に通す", () => {
  expect(commentKeyAction(keyEvent("Enter"), inInput)).toEqual({ type: "submit" });
  expect(commentKeyAction(keyEvent("Escape"), inInput)).toEqual({ type: "blurInput" });

  for (const key of ["1", "6", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", " "]) {
    expect(commentKeyAction(keyEvent(key), inInput)).toBeNull();
  }
  expect(commentKeyAction(keyEvent("Enter", { shiftKey: true }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Escape", { shiftKey: true }), inInput)).toBeNull();
});

test("日本語の変換中の Enter と Esc は送信やフォーカス解除にしない", () => {
  expect(commentKeyAction(keyEvent("Enter", { isComposing: true }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Enter", { keyCode: 229 }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Escape", { isComposing: true }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Escape", { keyCode: 229 }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Enter", { isComposing: true }), outsideInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Enter", { keyCode: 229 }), outsideInput)).toBeNull();
});

test("stepKindId は Figma の並び順で種類を動かし、端では反対の端へ移る", () => {
  expect(EXCLAMATION_KINDS.map((kind) => kind.id)).toEqual([
    "wa",
    "atsui",
    "omoshiroi",
    "naruhodo",
    "naichau",
    "kininaru",
  ]);
  expect(stepKindId("wa", 1)).toBe("atsui");
  expect(stepKindId("wa", -1)).toBe("kininaru");
  expect(stepKindId("kininaru", 1)).toBe("wa");
  expect(stepKindId("kininaru", -1)).toBe("naichau");
});

test("kindIdAt は 0〜5 で種類の ID を返し、範囲外では null を返す", () => {
  expect(kindIdAt(0)).toBe("wa");
  expect(kindIdAt(5)).toBe("kininaru");
  expect(kindIdAt(-1)).toBeNull();
  expect(kindIdAt(6)).toBeNull();
});
