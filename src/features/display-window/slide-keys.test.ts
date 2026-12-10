import { expect, test } from "vitest";
import { slideDirectionOf } from "./slide-keys";

const plain = {
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  isComposing: false,
};

test("← は前、→ と Space は次のスライドへの向きになる", () => {
  expect(slideDirectionOf({ ...plain, key: "ArrowLeft" })).toBe("previous");
  expect(slideDirectionOf({ ...plain, key: "ArrowRight" })).toBe("next");
  expect(slideDirectionOf({ ...plain, key: " " })).toBe("next");
});

test("ほかのキーは向きにならない", () => {
  expect(slideDirectionOf({ ...plain, key: "f" })).toBeNull();
});

test("修飾キーを押しているときと、日本語の変換中は向きにならない", () => {
  for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey", "isComposing"] as const) {
    expect(slideDirectionOf({ ...plain, key: "ArrowRight", [modifier]: true })).toBeNull();
  }
});
