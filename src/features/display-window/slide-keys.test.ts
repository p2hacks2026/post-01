import { beforeEach, expect, test, vi } from "vitest";
import { slideNumberAfter, slideStepOf } from "./slide-keys";

// Workers で動くテストには DOM がないので、ボタンの中かどうかだけを答える Element で代える
class FakeElement extends EventTarget {
  constructor(private readonly inButton: boolean) {
    super();
  }
  closest() {
    return this.inButton ? this : null;
  }
}

beforeEach(() => {
  vi.stubGlobal("Element", FakeElement);
  return () => vi.unstubAllGlobals();
});

const plain = {
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  isComposing: false,
  target: new FakeElement(false),
};
const onButton = new FakeElement(true);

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

test("発表者ツール画面の Enter は、ボタンにフォーカスがあるときだけ切り替えにならない", () => {
  expect(slideStepOf({ ...plain, key: "Enter", target: onButton }, "presenterTool")).toBeNull();
  expect(slideStepOf({ ...plain, key: "Enter" }, "presenterTool")).toBe("next");
  for (const key of [" ", "ArrowRight", "PageDown", "Home"]) {
    expect(slideStepOf({ ...plain, key, target: onButton }, "presenterTool")).not.toBeNull();
  }
});

test("発表画面に映る画面の Enter は、ボタンにフォーカスがあっても次への向きになる", () => {
  expect(slideStepOf({ ...plain, key: "Enter", target: onButton }, "projection")).toBe("next");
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
