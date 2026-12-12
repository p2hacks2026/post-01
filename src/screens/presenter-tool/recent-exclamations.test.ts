import type { Exclamation } from "@shared/exclamation";
import { expect, test } from "vitest";
import {
  addExclamations,
  changeReactionCounts,
  reactionCountsFromList,
  recentExclamations,
} from "./recent-exclamations";

const ORIGIN = Date.UTC(2026, 11, 10, 10, 0, 0);

function exclamation(
  id: string,
  slideNumber: number,
  secondsFromOrigin: number,
  text: string | null = id,
): Exclamation {
  return {
    id,
    slideNumber,
    position: { x: 0.5, y: 0.5 },
    kind: "naruhodo",
    text,
    username: null,
    sentAt: ORIGIN + secondsFromOrigin * 1000,
  };
}

test("発表のすべてのスライドの「！」が、新しい順にスライド番号つきで並ぶ", () => {
  const exclamations = [
    exclamation("a", 2, 10),
    exclamation("b", 1, 20),
    exclamation("c", 2, 30),
    exclamation("d", 3, 40),
  ];
  expect(
    recentExclamations(exclamations, ORIGIN, new Map()).map(({ id, slideNumber }) => ({
      id,
      slideNumber,
    })),
  ).toEqual([
    { id: "d", slideNumber: 3 },
    { id: "c", slideNumber: 2 },
    { id: "b", slideNumber: 1 },
    { id: "a", slideNumber: 2 },
  ]);
});

test("起点から送信時刻までを分と秒で出し、起点より前は「開始前」と出す", () => {
  const exclamations = [exclamation("a", 1, -1), exclamation("b", 1, 0), exclamation("c", 1, 75)];
  expect(
    recentExclamations(exclamations, ORIGIN, new Map()).map((item) => item.presentationTime),
  ).toEqual(["1:15", "0:00", "開始前"]);
});

test("経過時間が動いていなくて起点がないときは、どの「！」にも「開始前」と出す", () => {
  const exclamations = [exclamation("a", 1, 0), exclamation("b", 1, 75)];
  expect(
    recentExclamations(exclamations, null, new Map()).map((item) => item.presentationTime),
  ).toEqual(["開始前", "開始前"]);
});

test("文章のない「！」と、文章が空白だけの「！」は出さない", () => {
  const exclamations = [
    exclamation("a", 1, 10, null),
    exclamation("b", 1, 20, ""),
    exclamation("c", 1, 30, " \u3000"),
    exclamation("d", 1, 40, " あ "),
    exclamation("e", 1, 50, "あ"),
  ];
  expect(recentExclamations(exclamations, ORIGIN, new Map()).map((item) => item.id)).toEqual([
    "e",
    "d",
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

test("コメントごとに付いたリアクションの件数が入り、付いていないコメントは空になる", () => {
  const exclamations = [exclamation("a", 1, 10), exclamation("b", 1, 20)];
  const reactionCounts = reactionCountsFromList([
    { exclamationId: "a", counts: { wa: 2, atsui: 1 } },
  ]);
  expect(
    recentExclamations(exclamations, ORIGIN, reactionCounts).map(({ id, reactionCounts }) => ({
      id,
      reactionCounts,
    })),
  ).toEqual([
    { id: "b", reactionCounts: {} },
    { id: "a", reactionCounts: { wa: 2, atsui: 1 } },
  ]);
});

test("一覧を取り直すと、一覧にないコメントの件数は消える", () => {
  const before = reactionCountsFromList([
    { exclamationId: "a", counts: { wa: 1 } },
    { exclamationId: "b", counts: { naruhodo: 3 } },
  ]);
  const after = reactionCountsFromList([{ exclamationId: "b", counts: { naruhodo: 4 } }]);
  expect(before.get("a")).toEqual({ wa: 1 });
  expect([...after]).toEqual([["b", { naruhodo: 4 }]]);
});

test("届いた件数で、そのコメントの件数だけを置き換える", () => {
  const current = reactionCountsFromList([
    { exclamationId: "a", counts: { wa: 1, kininaru: 2 } },
    { exclamationId: "b", counts: { naruhodo: 3 } },
  ]);
  const changed = changeReactionCounts(current, { exclamationId: "a", counts: { wa: 2 } });
  expect(Object.fromEntries(changed)).toEqual({ a: { wa: 2 }, b: { naruhodo: 3 } });
  expect(current.get("a")).toEqual({ wa: 1, kininaru: 2 });
  const added = changeReactionCounts(changed, { exclamationId: "c", counts: { omoshiroi: 1 } });
  expect(added.get("c")).toEqual({ omoshiroi: 1 });
  const cleared = changeReactionCounts(added, { exclamationId: "b", counts: {} });
  expect(cleared.get("b")).toEqual({});
});
