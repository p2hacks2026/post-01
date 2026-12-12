import type { Exclamation } from "@shared/exclamation";
import { expect, test } from "vitest";
import {
  createPositionedBubbleState,
  getNextTimerAt,
  hoverDot,
  isHighlighted,
  leaveDot,
  onExclamationArrived,
  tickPositionedBubbles,
} from "./positioned-bubble-state";

const comment: Exclamation = {
  id: "a",
  slideNumber: 1,
  kind: "wa",
  position: { x: 0.5, y: 0.5 },
  username: null,
  text: "この視点はなかった！",
  sentAt: 0,
};

test("自分と他の人の新着は受信から各3秒間だけ表示する。同じIDの再受信で延長しない", () => {
  const first = onExclamationArrived(createPositionedBubbleState(1), comment, 1000);
  expect(onExclamationArrived(first, comment, 2000)).toBe(first);
  const both = onExclamationArrived(first, { ...comment, id: "b", username: "別の人" }, 2500);
  expect(getNextTimerAt(both)).toBe(4000);
  expect([...tickPositionedBubbles(both, 3999).autoShown.keys()]).toEqual(["a", "b"]);
  const second = tickPositionedBubbles(both, 4000);
  expect([...second.autoShown.keys()]).toEqual(["b"]);
  expect(getNextTimerAt(second)).toBe(5500);
  expect(tickPositionedBubbles(second, 5500).autoShown.size).toBe(0);
});

test("別ページに届いたもの、位置なしコメント、文章なしの点は自動表示の対象にしない", () => {
  const state = createPositionedBubbleState(1);
  for (const changes of [{ slideNumber: 2 }, { position: null }, { text: null }, { text: "　 " }]) {
    expect(onExclamationArrived(state, { ...comment, ...changes }, 1000)).toBe(state);
  }
});

test("点の中で動いている間は待機を延長し、最後の移動から500msで強調する", () => {
  const entered = hoverDot(createPositionedBubbleState(1), "a", true, 1000);
  const moved = hoverDot(entered, "a", true, 1350);
  expect(getNextTimerAt(moved)).toBe(1850);
  expect(isHighlighted(tickPositionedBubbles(moved, 1849), "a")).toBe(false);
  const shown = tickPositionedBubbles(moved, 1850);
  expect(isHighlighted(shown, "a")).toBe(true);
  expect(hoverDot(shown, "a", true, 1860)).toBe(shown);
  expect(isHighlighted(leaveDot(shown, "a"), "a")).toBe(false);
});

test("通過した点の待機を取り消し、遅れて届いた離脱で次の点の待機を消さない", () => {
  const entered = hoverDot(createPositionedBubbleState(1), "a", true, 1000);
  const left = leaveDot(entered, "a");
  expect(getNextTimerAt(left)).toBeNull();
  expect(isHighlighted(tickPositionedBubbles(left, 2000), "a")).toBe(false);
  const next = hoverDot(entered, "b", true, 1100);
  expect(leaveDot(next, "a")).toBe(next);
  expect(isHighlighted(tickPositionedBubbles(next, 1600), "b")).toBe(true);
});

test("文章なしの点も直ちにゴーストを隠す対象にするが静止タイマーを作らない", () => {
  const state = hoverDot(createPositionedBubbleState(1), "a", false, 100);
  expect(state.dotHover?.id).toBe("a");
  expect(getNextTimerAt(state)).toBeNull();
  expect(isHighlighted(state, "a")).toBe(false);
});

test("新着の点に静止したときは早い期限から処理し、3秒の期限後もホバー中の文章を残す", () => {
  const arrived = onExclamationArrived(createPositionedBubbleState(1), comment, 1000);
  const entered = hoverDot(arrived, "a", true, 1100);
  expect(getNextTimerAt(entered)).toBe(1600);
  const shown = tickPositionedBubbles(entered, 1600);
  expect(getNextTimerAt(shown)).toBe(4000);
  const afterExpiry = tickPositionedBubbles(shown, 4000);
  expect(afterExpiry.autoShown.size).toBe(0);
  expect(isHighlighted(afterExpiry, "a")).toBe(true);
});

test("点から離れても固定中の行と点は強調する。解除してもカーソルのある別の行は強調を保つ", () => {
  const state = { ...createPositionedBubbleState(1), pinnedId: "a", hoveredCommentId: "b" };
  expect(isHighlighted(leaveDot(state, "a"), "a")).toBe(true);
  expect(isHighlighted({ ...state, pinnedId: null }, "a")).toBe(false);
  expect(isHighlighted({ ...state, pinnedId: null }, "b")).toBe(true);
});
