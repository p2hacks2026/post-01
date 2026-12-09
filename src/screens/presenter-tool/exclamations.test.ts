import { expect, test } from "vitest";
import { mergeExclamations, toScreenExclamations } from "./exclamations";
import type { Exclamation } from "./mock-presenter-api";

function exclamation(id: string, sentAt: number, slideNumber = 1): Exclamation {
  return {
    id,
    slideNumber,
    position: { x: 0.5, y: 0.5 },
    kind: "wa",
    text: null,
    username: null,
    sentAt,
  };
}

test("一覧と配信で同じ ID の「！」が届いても 1 件にする", () => {
  const merged = mergeExclamations([exclamation("a", 1000)], [exclamation("a", 1000)]);
  expect(merged.map(({ id }) => id)).toEqual(["a"]);
});

test("送られた順に並べる", () => {
  const merged = mergeExclamations(
    [exclamation("b", 2000)],
    [exclamation("c", 3000), exclamation("a", 1000)],
  );
  expect(merged.map(({ id }) => id)).toEqual(["a", "b", "c"]);
});

test("現在のスライドの「！」だけを出す", () => {
  const exclamations = [exclamation("a", 1000, 1), exclamation("b", 2000, 2)];
  expect(toScreenExclamations(exclamations, 2, 0).map(({ id }) => id)).toEqual(["b"]);
});

test("時間は起点からの経過時間にする", () => {
  const [shown] = toScreenExclamations([exclamation("a", 75_000)], 1, 10_000);
  expect(shown!.time).toBe("1:05");
});

test("起点より前に送られた「！」の時間は 0:00 にする", () => {
  const [shown] = toScreenExclamations([exclamation("a", 5000)], 1, 10_000);
  expect(shown!.time).toBe("0:00");
});
