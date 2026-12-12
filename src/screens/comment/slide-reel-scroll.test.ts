import { describe, expect, test } from "vitest";
import {
  closestSlideForScrollTop,
  isEditableTarget,
  scrollTopForSlide,
  slideScrollKeyDelta,
} from "./slide-reel-scroll";

describe("scrollTopForSlide", () => {
  test("1 枚目は 0、以降はスライド間隔の倍数になる", () => {
    expect(scrollTopForSlide(1, 610)).toBe(0);
    expect(scrollTopForSlide(2, 610)).toBe(610);
    expect(scrollTopForSlide(4, 610)).toBe(1830);
    expect(scrollTopForSlide(0, 610)).toBe(0);
    expect(scrollTopForSlide(3, 0)).toBe(0);
  });
});

describe("closestSlideForScrollTop", () => {
  test("画面中央にいちばん近いスライド番号を返し、範囲内に丸める", () => {
    expect(closestSlideForScrollTop(0, 600, 5)).toBe(1);
    expect(closestSlideForScrollTop(299, 600, 5)).toBe(1);
    expect(closestSlideForScrollTop(301, 600, 5)).toBe(2);
    expect(closestSlideForScrollTop(1200, 600, 5)).toBe(3);
    expect(closestSlideForScrollTop(-100, 600, 5)).toBe(1);
    expect(closestSlideForScrollTop(9999, 600, 5)).toBe(5);
  });
});

describe("isEditableTarget", () => {
  test("入力要素や contentEditable のとき true、それ以外は false を返す", () => {
    expect(isEditableTarget({ tagName: "INPUT" } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: "textarea" } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: "SELECT" } as unknown as EventTarget)).toBe(true);
    expect(
      isEditableTarget({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget),
    ).toBe(true);
    expect(isEditableTarget({ tagName: "DIV" } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget({ tagName: "BUTTON" } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});

describe("slideScrollKeyDelta", () => {
  const plain = {
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    isComposing: false,
    target: { tagName: "BODY" } as unknown as EventTarget,
  };

  test("ArrowUp で -1、ArrowDown で +1、その他のキーは 0 を返す", () => {
    expect(slideScrollKeyDelta({ ...plain, key: "ArrowUp" })).toBe(-1);
    expect(slideScrollKeyDelta({ ...plain, key: "ArrowDown" })).toBe(1);
    expect(slideScrollKeyDelta({ ...plain, key: "ArrowLeft" })).toBe(0);
    expect(slideScrollKeyDelta({ ...plain, key: "ArrowRight" })).toBe(0);
    expect(slideScrollKeyDelta({ ...plain, key: "Enter" })).toBe(0);
  });

  test("入力欄にカーソルがある間と修飾キー・変換中のときは 0 を返す", () => {
    expect(
      slideScrollKeyDelta({
        ...plain,
        key: "ArrowUp",
        target: { tagName: "TEXTAREA" } as unknown as EventTarget,
      }),
    ).toBe(0);
    expect(
      slideScrollKeyDelta({
        ...plain,
        key: "ArrowDown",
        target: { tagName: "INPUT" } as unknown as EventTarget,
      }),
    ).toBe(0);
    for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey", "isComposing"] as const) {
      expect(slideScrollKeyDelta({ ...plain, key: "ArrowDown", [modifier]: true })).toBe(0);
    }
  });
});
