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
    repeat: false,
    ...overrides,
  };
}

const outsideSlide: CommentKeyContext = { inputFocused: false, cursorOnSlide: false };
const onSlide: CommentKeyContext = { inputFocused: false, cursorOnSlide: true };
const inInput: CommentKeyContext = { inputFocused: true, cursorOnSlide: false };

test("入力欄外で 1〜6 を押したとき、対応する種類の選択になり、カーソルがスライド上ならその位置に置く判定になる", () => {
  for (let index = 0; index < 6; index++) {
    const key = String(index + 1);
    expect(commentKeyAction(keyEvent(key), outsideSlide)).toEqual({
      type: "selectKind",
      kindIndex: index,
      placeAtCursor: false,
    });
    expect(commentKeyAction(keyEvent(key), onSlide)).toEqual({
      type: "selectKind",
      kindIndex: index,
      placeAtCursor: true,
    });
  }
});

test("数字キーの長押しリピートのときは、スライド上でもその位置に置く判定にしない", () => {
  expect(commentKeyAction(keyEvent("2", { repeat: true }), onSlide)).toEqual({
    type: "selectKind",
    kindIndex: 1,
    placeAtCursor: false,
  });
});

test("入力欄外で 1〜6 以外の数字やそのほかの文字キーを押したとき、入力欄へフォーカスを移して入力開始になる", () => {
  for (const event of [
    keyEvent("a"),
    keyEvent("A", { shiftKey: true }),
    keyEvent("!", { shiftKey: true }),
    keyEvent("あ"),
    keyEvent("0"),
    keyEvent("7"),
    keyEvent("8"),
    keyEvent("9"),
    keyEvent("Process", { keyCode: 229 }),
  ]) {
    expect(commentKeyAction(event, outsideSlide)).toEqual({ type: "focusInputAndType" });
    expect(commentKeyAction(event, onSlide)).toEqual({ type: "focusInputAndType" });
  }
});

test("入力欄外で ← と → を押したとき、種類の循環切替になる", () => {
  expect(commentKeyAction(keyEvent("ArrowLeft"), outsideSlide)).toEqual({
    type: "stepKind",
    delta: -1,
  });
  expect(commentKeyAction(keyEvent("ArrowRight"), outsideSlide)).toEqual({
    type: "stepKind",
    delta: 1,
  });
});

test("入力欄外で ↑ と ↓ を押したとき、前後のスライド移動の判定になる", () => {
  expect(commentKeyAction(keyEvent("ArrowUp"), outsideSlide)).toEqual({
    type: "stepSlide",
    direction: "previous",
  });
  expect(commentKeyAction(keyEvent("ArrowDown"), outsideSlide)).toEqual({
    type: "stepSlide",
    direction: "next",
  });
});

test("入力欄外で Enter を押したとき、キーボードでフォーカスしたボタン上ならボタンに任せ、それ以外は送信になる", () => {
  expect(commentKeyAction(keyEvent("Enter"), outsideSlide)).toEqual({ type: "submit" });
  expect(commentKeyAction(keyEvent("Enter"), { ...outsideSlide, onButton: true })).toBeNull();
});

test("入力欄外で特殊キーやスペース、修飾キー付きのキーを押したとき、何もしない", () => {
  for (const key of [" ", "Tab", "Escape", "Backspace", "Shift", "Home", "End", "F5"]) {
    expect(commentKeyAction(keyEvent(key), outsideSlide)).toBeNull();
  }
  for (const modifier of ["altKey", "ctrlKey", "metaKey"] as const) {
    for (const key of ["1", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "a"]) {
      expect(commentKeyAction(keyEvent(key, { [modifier]: true }), onSlide)).toBeNull();
    }
  }
  for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"]) {
    expect(commentKeyAction(keyEvent(key, { shiftKey: true }), outsideSlide)).toBeNull();
  }
});

test("入力欄にフォーカスがあるとき、Enter は送信、Esc はフォーカス解除になり、ほかのキーは文字入力に通す", () => {
  expect(commentKeyAction(keyEvent("Enter"), inInput)).toEqual({ type: "submit" });
  expect(commentKeyAction(keyEvent("Escape"), inInput)).toEqual({ type: "blurInput" });

  for (const key of ["1", "6", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", " "]) {
    expect(commentKeyAction(keyEvent(key), { ...inInput, cursorOnSlide: true })).toBeNull();
  }
  expect(commentKeyAction(keyEvent("Enter", { shiftKey: true }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Escape", { shiftKey: true }), inInput)).toBeNull();
});

test("日本語の変換中の Enter と Esc は送信やフォーカス解除にしない", () => {
  expect(commentKeyAction(keyEvent("Enter", { isComposing: true }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Enter", { keyCode: 229 }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Escape", { isComposing: true }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Escape", { keyCode: 229 }), inInput)).toBeNull();
  expect(commentKeyAction(keyEvent("Enter", { isComposing: true }), outsideSlide)).toBeNull();
  expect(commentKeyAction(keyEvent("Enter", { keyCode: 229 }), outsideSlide)).toBeNull();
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
