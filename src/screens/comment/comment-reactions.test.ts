import { expect, test } from "vitest";
import {
  applyReactionsChanged,
  countsOf,
  mineOf,
  NO_REACTIONS,
  reactionsFromList,
  setMyReaction,
} from "./comment-reactions";

const listed = reactionsFromList({
  reactions: [{ exclamationId: "a", counts: { wa: 3, atsui: 1 } }],
  myReactions: [{ exclamationId: "a", kinds: ["atsui"] }],
});

test("一覧の件数と自分が付けた種類が、コメントごとに入る", () => {
  expect(countsOf(listed, "a")).toEqual({ wa: 3, atsui: 1 });
  expect([...mineOf(listed, "a")]).toEqual(["atsui"]);
  expect(countsOf(listed, "b")).toEqual({});
  expect(mineOf(listed, "b").size).toBe(0);
});

test("付けると、その種類が1つ増えて自分が付けた種類に入る", () => {
  const added = setMyReaction(listed, "a", "wa", true);
  expect(countsOf(added, "a")).toEqual({ wa: 4, atsui: 1 });
  expect(mineOf(added, "a").has("wa")).toBe(true);
});

test("まだ何も付いていないコメントに付けると、その種類が1件になる", () => {
  const added = setMyReaction(NO_REACTIONS, "b", "naruhodo", true);
  expect(countsOf(added, "b")).toEqual({ naruhodo: 1 });
});

test("外して0件になった種類は、キーごとなくなる", () => {
  const removed = setMyReaction(listed, "a", "atsui", false);
  expect(countsOf(removed, "a")).toEqual({ wa: 3 });
  expect(mineOf(removed, "a").has("atsui")).toBe(false);
});

test("自分が付けた種類にもう一度付けても、自分が付けていない種類を外しても、何も変わらない", () => {
  expect(setMyReaction(listed, "a", "atsui", true)).toBe(listed);
  expect(setMyReaction(listed, "a", "wa", false)).toBe(listed);
});

test("断られて逆の操作で戻すと、件数と自分が付けた種類が押す前に戻る", () => {
  const added = setMyReaction(listed, "a", "wa", true);
  const reverted = setMyReaction(added, "a", "wa", false);
  expect(countsOf(reverted, "a")).toEqual(countsOf(listed, "a"));
  expect([...mineOf(reverted, "a")]).toEqual([...mineOf(listed, "a")]);
});

test("届いた件数は、先に変えた件数ごとそのコメントの件数を置き換え、自分が付けた種類は残す", () => {
  const added = setMyReaction(listed, "a", "wa", true);
  const changed = applyReactionsChanged(added, { exclamationId: "a", counts: { wa: 4 } });
  expect(countsOf(changed, "a")).toEqual({ wa: 4 });
  expect(mineOf(changed, "a").has("wa")).toBe(true);
});

test("同じ件数が2回届いても、件数は変わらない", () => {
  const message = { exclamationId: "a", counts: { wa: 4, atsui: 1 } };
  const once = applyReactionsChanged(listed, message);
  expect(countsOf(applyReactionsChanged(once, message), "a")).toEqual(countsOf(once, "a"));
});

test("届いた件数は、ほかのコメントの件数を変えない", () => {
  const changed = applyReactionsChanged(listed, { exclamationId: "b", counts: { kininaru: 2 } });
  expect(countsOf(changed, "a")).toEqual({ wa: 3, atsui: 1 });
  expect(countsOf(changed, "b")).toEqual({ kininaru: 2 });
});
