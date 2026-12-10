import { expect, test } from "vitest";
import { slideStepForKey, type SlideKeyEvent } from "./slide-keys";

function key(key: string, options: Partial<Omit<SlideKeyEvent, "key">> = {}): SlideKeyEvent {
  return {
    key,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    isComposing: false,
    ...options,
  };
}

test("→ と Space は次に、← は前に切り替える", () => {
  expect(slideStepForKey(key("ArrowRight"))).toBe(1);
  expect(slideStepForKey(key(" "))).toBe(1);
  expect(slideStepForKey(key("ArrowLeft"))).toBe(-1);
});

test("修飾キーを押しているときと日本語の変換中は、切り替えに使わない", () => {
  expect(slideStepForKey(key("ArrowRight", { metaKey: true }))).toBeNull();
  expect(slideStepForKey(key("ArrowLeft", { shiftKey: true }))).toBeNull();
  expect(slideStepForKey(key(" ", { isComposing: true }))).toBeNull();
});

test("ほかのキーは切り替えに使わない", () => {
  expect(slideStepForKey(key("Enter"))).toBeNull();
  expect(slideStepForKey(key("ArrowUp"))).toBeNull();
});
