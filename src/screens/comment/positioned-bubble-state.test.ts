import type { Exclamation } from "@shared/exclamation";
import { describe, expect, test } from "vitest";
import {
  AUTO_BUBBLE_DURATION_MS,
  HOVER_DWELL_DURATION_MS,
  createPositionedBubbleState,
  getNextTimerAt,
  isAutoShown,
  isBubbleVisible,
  isCommentHighlighted,
  isDotHighlighted,
  isPositionedComment,
  onCommentPointerEnter,
  onCommentPointerLeave,
  onDotPointerEnter,
  onDotPointerLeave,
  onExclamationArrived,
  onSlideChange,
  tickPositionedBubbles,
} from "./positioned-bubble-state";

function comment(id: string, overrides: Partial<Exclamation> = {}): Exclamation {
  return {
    id,
    slideNumber: 1,
    position: { x: 0.5, y: 0.5 },
    kind: "wa",
    text: "すごい視点！",
    username: "ゲスト",
    sentAt: 0,
    ...overrides,
  };
}

describe("isPositionedComment", () => {
  test("位置と文章の両方があるとき true を返す", () => {
    expect(isPositionedComment(comment("a"))).toBe(true);
  });

  test("位置がないとき false を返す", () => {
    expect(isPositionedComment(comment("a", { position: null }))).toBe(false);
  });

  test("文章がないか空白だけのとき false を返す", () => {
    expect(isPositionedComment(comment("a", { text: null }))).toBe(false);
    expect(isPositionedComment(comment("b", { text: "" }))).toBe(false);
    expect(isPositionedComment(comment("c", { text: "   　 " }))).toBe(false);
  });
});

describe("onExclamationArrived", () => {
  test("見ているスライドに位置つきコメントが届いたとき、3秒間だけ吹き出しを出し強調は付けない", () => {
    const initial = createPositionedBubbleState(1);
    const arrived = onExclamationArrived(initial, comment("a", { username: "自分" }), 1000);

    expect(isAutoShown(arrived, "a")).toBe(true);
    expect(isBubbleVisible(arrived, "a")).toBe(true);
    expect(isDotHighlighted(arrived, "a")).toBe(false);
    expect(isCommentHighlighted(arrived, "a")).toBe(false);

    const beforeExpiry = tickPositionedBubbles(arrived, 1000 + AUTO_BUBBLE_DURATION_MS - 1);
    expect(isBubbleVisible(beforeExpiry, "a")).toBe(true);

    const atExpiry = tickPositionedBubbles(beforeExpiry, 1000 + AUTO_BUBBLE_DURATION_MS);
    expect(isAutoShown(atExpiry, "a")).toBe(false);
    expect(isBubbleVisible(atExpiry, "a")).toBe(false);
  });

  test("ほかの人の位置つきコメントも見ているスライドなら3秒間吹き出しを出す", () => {
    const initial = createPositionedBubbleState(2);
    const arrived = onExclamationArrived(
      initial,
      comment("other", { slideNumber: 2, username: "ほかの人" }),
      500,
    );

    expect(isBubbleVisible(arrived, "other")).toBe(true);
    expect(isBubbleVisible(tickPositionedBubbles(arrived, 3499), "other")).toBe(true);
    expect(isBubbleVisible(tickPositionedBubbles(arrived, 3500), "other")).toBe(false);
  });

  test("違うスライドを見ている間に届いた位置つきコメントは、あとでそのスライドへ移っても吹き出しを出さない", () => {
    const viewing1 = createPositionedBubbleState(1);
    const ignored = onExclamationArrived(viewing1, comment("s2", { slideNumber: 2 }), 1000);

    expect(ignored).toBe(viewing1);
    expect(isBubbleVisible(ignored, "s2")).toBe(false);

    const movedTo2 = onSlideChange(ignored, 2);
    expect(isBubbleVisible(movedTo2, "s2")).toBe(false);
    expect(isDotHighlighted(movedTo2, "s2")).toBe(false);
  });

  test("位置なしコメントや文章なしリアクションは、見ているスライドに届いても自動表示しない", () => {
    const initial = createPositionedBubbleState(1);
    expect(onExclamationArrived(initial, comment("no-pos", { position: null }), 1000)).toBe(
      initial,
    );
    expect(onExclamationArrived(initial, comment("no-text", { text: null }), 1000)).toBe(initial);
    expect(onExclamationArrived(initial, comment("blank", { text: "  " }), 1000)).toBe(initial);
  });

  test("同じ ID の位置つきコメントが重複して届いたとき、二重登録や期限延長をしない", () => {
    const initial = createPositionedBubbleState(1);
    const first = onExclamationArrived(initial, comment("a"), 1000);
    const duplicate = onExclamationArrived(first, comment("a"), 2500);

    expect(duplicate).toBe(first);
    expect(getNextTimerAt(duplicate)).toBe(4000);
  });

  test("複数の位置つきコメントが時間差で届いたとき、それぞれ3秒後に個別に消える", () => {
    const initial = createPositionedBubbleState(1);
    const afterA = onExclamationArrived(initial, comment("a"), 1000);
    const afterB = onExclamationArrived(afterA, comment("b"), 2000);

    expect(isBubbleVisible(afterB, "a")).toBe(true);
    expect(isBubbleVisible(afterB, "b")).toBe(true);

    const at4000 = tickPositionedBubbles(afterB, 4000);
    expect(isBubbleVisible(at4000, "a")).toBe(false);
    expect(isBubbleVisible(at4000, "b")).toBe(true);

    const at5000 = tickPositionedBubbles(at4000, 5000);
    expect(isBubbleVisible(at5000, "b")).toBe(false);
  });
});

describe("onDotPointerEnter / onDotPointerLeave", () => {
  test("点にカーソルを乗せた直後と199msでは出さず、200ms止めたときだけ文章とコメント欄の強調を出し点は拡大しない", () => {
    expect(HOVER_DWELL_DURATION_MS).toBe(200);
    const initial = createPositionedBubbleState(1);
    const entered = onDotPointerEnter(initial, "a", 1000);

    expect(isBubbleVisible(entered, "a")).toBe(false);
    expect(isDotHighlighted(entered, "a")).toBe(false);
    expect(isCommentHighlighted(entered, "a")).toBe(false);

    const at199 = tickPositionedBubbles(entered, 1000 + HOVER_DWELL_DURATION_MS - 1);
    expect(at199).toBe(entered);
    expect(isBubbleVisible(at199, "a")).toBe(false);

    const at200 = tickPositionedBubbles(at199, 1000 + HOVER_DWELL_DURATION_MS);
    expect(isBubbleVisible(at200, "a")).toBe(true);
    expect(isDotHighlighted(at200, "a")).toBe(false);
    expect(isCommentHighlighted(at200, "a")).toBe(true);
    expect(at200.pendingHover).toBeNull();
  });

  test("200ms たつ前にカーソルを離すと、通過扱いになり200ms後も文章が出ない", () => {
    const initial = createPositionedBubbleState(1);
    const entered = onDotPointerEnter(initial, "a", 1000);
    const left = onDotPointerLeave(entered, "a");

    expect(left.pendingHover).toBeNull();
    expect(getNextTimerAt(left)).toBeNull();

    const later = tickPositionedBubbles(left, 2000);
    expect(isBubbleVisible(later, "a")).toBe(false);
    expect(isDotHighlighted(later, "a")).toBe(false);
    expect(isCommentHighlighted(later, "a")).toBe(false);
  });

  test("ホバー静止で文章が出たあとにカーソルを離すと、文章と相互強調が消える", () => {
    const initial = createPositionedBubbleState(1);
    const shown = tickPositionedBubbles(onDotPointerEnter(initial, "a", 1000), 1200);
    const left = onDotPointerLeave(shown, "a");

    expect(isBubbleVisible(left, "a")).toBe(false);
    expect(isDotHighlighted(left, "a")).toBe(false);
    expect(isCommentHighlighted(left, "a")).toBe(false);
  });

  test("別の点へカーソルを移すと前の点の表示が消え、新しい点の200ms計測が始まる", () => {
    const initial = createPositionedBubbleState(1);
    const shownA = tickPositionedBubbles(onDotPointerEnter(initial, "a", 1000), 1200);
    const enterB = onDotPointerEnter(shownA, "b", 1300);

    expect(isBubbleVisible(enterB, "a")).toBe(false);
    expect(isBubbleVisible(enterB, "b")).toBe(false);
    expect(getNextTimerAt(enterB)).toBe(1500);

    const shownB = tickPositionedBubbles(enterB, 1500);
    expect(isBubbleVisible(shownB, "b")).toBe(true);
    expect(isCommentHighlighted(shownB, "b")).toBe(true);
  });

  test("別の点の leave が遅れて届いても、現在計測中または表示中の点を解除しない", () => {
    const initial = createPositionedBubbleState(1);
    const enterB = onDotPointerEnter(onDotPointerEnter(initial, "a", 1000), "b", 1100);
    const staleLeaveA = onDotPointerLeave(enterB, "a");

    expect(staleLeaveA).toBe(enterB);
    expect(staleLeaveA.pendingHover).toEqual({ id: "b", activatesAt: 1300 });
  });

  test("すでにホバー表示中の点へ再度 enter したとき、表示を保ち再待機しない", () => {
    const initial = createPositionedBubbleState(1);
    const shown = tickPositionedBubbles(onDotPointerEnter(initial, "a", 1000), 1200);
    const reentered = onDotPointerEnter(shown, "a", 2000);

    expect(reentered).toBe(shown);
    expect(isBubbleVisible(reentered, "a")).toBe(true);
    expect(reentered.pendingHover).toBeNull();
  });
});

describe("onCommentPointerEnter / onCommentPointerLeave", () => {
  test("コメント欄の位置つきコメントにホバーすると、スライドの点とコメント欄の両方が強調され吹き出しは出ない", () => {
    const initial = createPositionedBubbleState(1);
    const hovered = onCommentPointerEnter(initial, "a");

    expect(isDotHighlighted(hovered, "a")).toBe(true);
    expect(isCommentHighlighted(hovered, "a")).toBe(true);
    expect(isBubbleVisible(hovered, "a")).toBe(false);

    const left = onCommentPointerLeave(hovered, "a");
    expect(isDotHighlighted(left, "a")).toBe(false);
    expect(isCommentHighlighted(left, "a")).toBe(false);
  });

  test("別のコメントの leave が遅れて届いても、現在のコメント欄ホバーを解除しない", () => {
    const initial = createPositionedBubbleState(1);
    const hoveredB = onCommentPointerEnter(onCommentPointerEnter(initial, "a"), "b");

    expect(onCommentPointerLeave(hoveredB, "a")).toBe(hoveredB);
    expect(isDotHighlighted(hoveredB, "b")).toBe(true);
  });

  test("3秒自動表示中のコメントにコメント欄からホバーすると、3秒後に吹き出しだけ消えて強調は残る", () => {
    const initial = createPositionedBubbleState(1);
    const state = onCommentPointerEnter(onExclamationArrived(initial, comment("a"), 1000), "a");

    expect(isBubbleVisible(state, "a")).toBe(true);
    expect(isDotHighlighted(state, "a")).toBe(true);
    expect(isCommentHighlighted(state, "a")).toBe(true);

    const after3s = tickPositionedBubbles(state, 4000);
    expect(isBubbleVisible(after3s, "a")).toBe(false);
    expect(isDotHighlighted(after3s, "a")).toBe(true);
    expect(isCommentHighlighted(after3s, "a")).toBe(true);
  });
});

describe("onSlideChange / getNextTimerAt", () => {
  test("スライドを切り替えると自動表示・ホバー待機・ホバー表示がすべて消え、戻しても復活しない", () => {
    let state = createPositionedBubbleState(1);
    state = onExclamationArrived(state, comment("auto"), 1000);
    state = tickPositionedBubbles(onDotPointerEnter(state, "shown", 1050), 1250);
    state = onDotPointerEnter(state, "hover", 1300);

    const nextSlide = onSlideChange(state, 2);
    expect(nextSlide.viewingSlide).toBe(2);
    expect(isBubbleVisible(nextSlide, "auto")).toBe(false);
    expect(isBubbleVisible(nextSlide, "shown")).toBe(false);
    expect(nextSlide.pendingHover).toBeNull();
    expect(getNextTimerAt(nextSlide)).toBeNull();

    const backTo1 = onSlideChange(nextSlide, 1);
    expect(isBubbleVisible(backTo1, "auto")).toBe(false);
    expect(isBubbleVisible(backTo1, "shown")).toBe(false);
  });

  test("同じスライド番号への onSlideChange は状態をそのまま返す", () => {
    const state = tickPositionedBubbles(
      onDotPointerEnter(createPositionedBubbleState(1), "a", 1000),
      1200,
    );
    expect(onSlideChange(state, 1)).toBe(state);
  });

  test("自動表示とホバー待機が重なるとき、getNextTimerAt は最も早い時刻を返す", () => {
    let state = createPositionedBubbleState(1);
    expect(getNextTimerAt(state)).toBeNull();

    state = onExclamationArrived(state, comment("a"), 1000); // 4000
    state = onExclamationArrived(state, comment("b"), 1200); // 4200
    state = onDotPointerEnter(state, "c", 1300); // 1500
    expect(getNextTimerAt(state)).toBe(1500);

    state = tickPositionedBubbles(state, 1500);
    expect(getNextTimerAt(state)).toBe(4000);

    state = tickPositionedBubbles(state, 4000);
    expect(getNextTimerAt(state)).toBe(4200);

    state = tickPositionedBubbles(state, 4200);
    expect(getNextTimerAt(state)).toBeNull();
  });
});
