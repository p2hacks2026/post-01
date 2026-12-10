import type { Exclamation } from "@shared/exclamation";
import { expect, test } from "vitest";
import { addExclamations, recentExclamations } from "./recent-exclamations";

const ORIGIN = Date.UTC(2026, 11, 10, 10, 0, 0);

function exclamation(id: string, slideNumber: number, secondsFromOrigin: number): Exclamation {
  return {
    id,
    slideNumber,
    position: { x: 0.5, y: 0.5 },
    kind: "naruhodo",
    text: id,
    username: null,
    sentAt: ORIGIN + secondsFromOrigin * 1000,
  };
}

test("現在のスライドの「！」だけが、新しい順に並ぶ", () => {
  const exclamations = [
    exclamation("a", 2, 10),
    exclamation("b", 1, 20),
    exclamation("c", 2, 30),
    exclamation("d", 3, 40),
  ];
  expect(recentExclamations(exclamations, 2, ORIGIN).map((item) => item.id)).toEqual(["c", "a"]);
});

test("起点から送信時刻までを分と秒で出し、起点より前は「開始前」と出す", () => {
  const exclamations = [exclamation("a", 1, -1), exclamation("b", 1, 0), exclamation("c", 1, 75)];
  expect(recentExclamations(exclamations, 1, ORIGIN).map((item) => item.presentationTime)).toEqual([
    "01:15",
    "00:00",
    "開始前",
  ]);
});

test("経過時間が動いていなくて起点がないときは、どの「！」にも「開始前」と出す", () => {
  const exclamations = [exclamation("a", 1, 0), exclamation("b", 1, 75)];
  expect(recentExclamations(exclamations, 1, null).map((item) => item.presentationTime)).toEqual([
    "開始前",
    "開始前",
  ]);
});

test("一覧で取った「！」と届いた「！」に同じ ID があっても、二重に入らない", () => {
  const received = [exclamation("a", 1, 10), exclamation("b", 1, 20)];
  const listed = [exclamation("a", 1, 10), exclamation("b", 1, 20), exclamation("c", 1, 30)];
  expect(addExclamations(received, listed).map((item) => item.id)).toEqual(["a", "b", "c"]);
  expect(addExclamations(received, [exclamation("b", 1, 20)]).map((item) => item.id)).toEqual([
    "a",
    "b",
  ]);
});
