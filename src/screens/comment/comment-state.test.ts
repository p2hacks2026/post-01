import type { Exclamation } from "@shared/exclamation";
import { expect, test } from "vitest";
import {
  addExclamations,
  currentSlideAfter,
  exclamationsOnSlide,
  slideToShow,
} from "./comment-state";

function exclamation(id: string, slideNumber = 1): Exclamation {
  return {
    id,
    slideNumber,
    position: { x: 0.5, y: 0.5 },
    kind: "wa",
    text: null,
    username: null,
    sentAt: 0,
  };
}

const ids = (items: readonly Exclamation[]) => items.map((item) => item.id);

test("一覧と WebSocket の両方にある「！」は、1つだけ入る", () => {
  const received = addExclamations([], [exclamation("a")]);
  const listed = addExclamations(received, [exclamation("a"), exclamation("b")]);
  expect(ids(listed)).toEqual(["a", "b"]);
});

test("一覧を取っている間に届いた「！」は、一覧を足したあとも残る", () => {
  const received = addExclamations([], [exclamation("late")]);
  expect(ids(addExclamations(received, [exclamation("a")]))).toEqual(["late", "a"]);
});

test("開いたときとつないだあとに取った一覧は、重なる「！」を1つにし、間に送られた「！」を足す", () => {
  const opened = addExclamations([], [exclamation("a"), exclamation("b")]);
  const connected = addExclamations(opened, [exclamation("a"), exclamation("b"), exclamation("c")]);
  expect(ids(connected)).toEqual(["a", "b", "c"]);
});

test("同じ一覧を2回足しても、すべてが重なるので増えない", () => {
  const listed = [exclamation("a"), exclamation("b")];
  expect(ids(addExclamations(addExclamations([], listed), listed))).toEqual(["a", "b"]);
});

test("1回で足す中に同じ ID が2つあっても、1つだけ入る", () => {
  expect(ids(addExclamations([], [exclamation("a"), exclamation("a")]))).toEqual(["a"]);
});

test("開いたときの一覧が空なら、つないだあとの一覧の「！」がすべて入る", () => {
  const opened = addExclamations([], []);
  expect(opened).toEqual([]);
  expect(ids(addExclamations(opened, [exclamation("a")]))).toEqual(["a"]);
});

test("表示する部分には、出しているスライドの「！」だけを渡す", () => {
  const all = [exclamation("a", 1), exclamation("b", 2), exclamation("c", 1)];
  expect(ids(exclamationsOnSlide(all, 1))).toEqual(["a", "c"]);
  expect(exclamationsOnSlide(all, 3)).toEqual([]);
});

test("現在のスライドは、スライドを持つメッセージで変わる", () => {
  expect(currentSlideAfter(1, { type: "current_slide_changed", currentSlide: 2 })).toBe(2);
  expect(currentSlideAfter(1, { type: "snapshot", state: "presenting", currentSlide: 3 })).toBe(3);
  expect(currentSlideAfter(1, { type: "state_changed", state: "ended", currentSlide: 4 })).toBe(4);
});

test("現在のスライドが null のメッセージと、スライドを持たないメッセージでは変わらない", () => {
  expect(currentSlideAfter(2, { type: "snapshot", state: "preparing", currentSlide: null })).toBe(
    2,
  );
  expect(currentSlideAfter(2, { type: "exclamation_added", exclamation: exclamation("a") })).toBe(
    2,
  );
  expect(currentSlideAfter(2, { type: "timer_changed", timerStartedAt: null })).toBe(2);
});

test("入力の枠が出ていないときは、現在のスライドを出す", () => {
  expect(slideToShow(3, null)).toBe(3);
});

test("入力の枠が出ている間は、現在のスライドが変わっても枠を出したスライドを出す", () => {
  expect(slideToShow(4, 3)).toBe(3);
  expect(slideToShow(null, 3)).toBe(3);
});
