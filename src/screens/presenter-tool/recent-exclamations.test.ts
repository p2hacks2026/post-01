import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import { expect, test } from "vitest";
import {
  addExclamations,
  changeReactionCounts,
  reactionCountsFromList,
  recentExclamations,
  textlessExclamationGroups,
} from "./recent-exclamations";

const ORIGIN = Date.UTC(2026, 11, 10, 10, 0, 0);

function exclamation(
  id: string,
  slideNumber: number,
  secondsFromOrigin: number,
  text: string | null = id,
  kind: ExclamationKindId = "naruhodo",
): Exclamation {
  return {
    id,
    slideNumber,
    position: { x: 0.5, y: 0.5 },
    kind,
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

test("文章のない「！」が 0 件のときは空の配列を返す", () => {
  expect(textlessExclamationGroups([])).toEqual([]);
  expect(textlessExclamationGroups([exclamation("a", 1, 10, "コメントあり", "wa")])).toEqual([]);
});

test("文章付き「！」を除外し、null・空文字・空白だけの「！」だけを連続同種で新着順にまとめる", () => {
  const exclamations = [
    exclamation("n1", 1, 10, null, "naruhodo"),
    exclamation("with-text", 1, 15, "文章あり", "atsui"),
    exclamation("w1", 1, 20, "", "wa"),
    exclamation("w2", 1, 21, " \u3000 ", "wa"),
    exclamation("o1", 2, 30, null, "omoshiroi"),
    exclamation("k1", 2, 40, null, "kininaru"),
    exclamation("k2", 2, 41, "", "kininaru"),
    exclamation("k3", 2, 42, "  ", "kininaru"),
  ];

  expect(textlessExclamationGroups(exclamations)).toEqual([
    { id: "k1", kind: "kininaru", count: 3 },
    { id: "o1", kind: "omoshiroi", count: 1 },
    { id: "w1", kind: "wa", count: 2 },
    { id: "n1", kind: "naruhodo", count: 1 },
  ]);
});

test("同じ種類が連続して届いてもグループ ID は最初に届いた「！」の ID のまま変わらない", () => {
  const first = [exclamation("k1", 1, 10, null, "kininaru")];
  const second = [...first, exclamation("k2", 1, 11, null, "kininaru")];
  const third = [...second, exclamation("w1", 1, 12, null, "wa")];

  expect(textlessExclamationGroups(first)).toEqual([{ id: "k1", kind: "kininaru", count: 1 }]);
  expect(textlessExclamationGroups(second)).toEqual([{ id: "k1", kind: "kininaru", count: 2 }]);
  expect(textlessExclamationGroups(third)).toEqual([
    { id: "w1", kind: "wa", count: 1 },
    { id: "k1", kind: "kininaru", count: 2 },
  ]);
});

test("別種類を挟んで同じ種類が再び届いたときは別のグループに分かれる", () => {
  const exclamations = [
    exclamation("w1", 1, 10, null, "wa"),
    exclamation("a1", 1, 20, null, "atsui"),
    exclamation("w2", 1, 30, null, "wa"),
  ];

  expect(textlessExclamationGroups(exclamations)).toEqual([
    { id: "w2", kind: "wa", count: 1 },
    { id: "a1", kind: "atsui", count: 1 },
    { id: "w1", kind: "wa", count: 1 },
  ]);
});

test("同じ送信時刻でも到着順を保ってグループ化する", () => {
  const exclamations = [
    exclamation("k1", 1, 10, null, "kininaru"),
    exclamation("k2", 1, 10, null, "kininaru"),
    exclamation("w1", 1, 10, null, "wa"),
  ];

  expect(textlessExclamationGroups(exclamations)).toEqual([
    { id: "w1", kind: "wa", count: 1 },
    { id: "k1", kind: "kininaru", count: 2 },
  ]);
});

test("上限を超える古いグループは切り捨てる", () => {
  const kinds: ExclamationKindId[] = [
    "wa",
    "naichau",
    "naruhodo",
    "omoshiroi",
    "kininaru",
    "atsui",
  ];
  const exclamations = Array.from({ length: 20 }, (_, i) =>
    exclamation(`e${i}`, 1, i, null, kinds[i % kinds.length]!),
  );

  const groups = textlessExclamationGroups(exclamations);
  expect(groups).toHaveLength(16);
  expect(groups[0]?.id).toBe("e19");
  expect(groups[15]?.id).toBe("e4");
});
