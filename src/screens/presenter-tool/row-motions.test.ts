import { expect, test } from "vitest";
import { rowMotions } from "./row-motions";

test("先頭に1件入ると、新しい行は出し、前からある行は元の位置から動かす", () => {
  const previous = new Map([
    ["a", 0],
    ["b", 60],
  ]);
  const rows = [
    { id: "c", top: 0, offset: 0 },
    { id: "a", top: 60, offset: 0 },
    { id: "b", top: 120, offset: 0 },
  ];

  expect(rowMotions(previous, rows)).toEqual([
    { id: "c", kind: "enter" },
    { id: "a", kind: "move", from: -60 },
    { id: "b", kind: "move", from: -60 },
  ]);
});

test("動いている途中に次が入ると、いま見えている位置から動かし直す", () => {
  // a は 0 から 60 へ動く途中で、いま -20 の位置（見た目は 40）にある
  const previous = new Map([
    ["b", 0],
    ["a", 60],
  ]);
  const rows = [
    { id: "c", top: 0, offset: 0 },
    { id: "b", top: 60, offset: 0 },
    { id: "a", top: 120, offset: -20 },
  ];

  expect(rowMotions(previous, rows)).toContainEqual({ id: "a", kind: "move", from: -80 });
});

test("一度に複数入ると、前からある行はその高さの分を動かす", () => {
  const previous = new Map([["a", 0]]);
  const rows = [
    { id: "c", top: 0, offset: 0 },
    { id: "b", top: 60, offset: 0 },
    { id: "a", top: 140, offset: 0 },
  ];

  expect(rowMotions(previous, rows)).toEqual([
    { id: "c", kind: "enter" },
    { id: "b", kind: "enter" },
    { id: "a", kind: "move", from: -140 },
  ]);
});

test("途中に入ると、その下の行だけを動かす", () => {
  const previous = new Map([
    ["a", 0],
    ["b", 60],
  ]);
  const rows = [
    { id: "a", top: 0, offset: 0 },
    { id: "c", top: 60, offset: 0 },
    { id: "b", top: 120, offset: 0 },
  ];

  expect(rowMotions(previous, rows)).toEqual([
    { id: "c", kind: "enter" },
    { id: "b", kind: "move", from: -60 },
  ]);
});

test("位置が変わっていなければ、動いている途中の行にも触らない", () => {
  const previous = new Map([
    ["c", 0],
    ["a", 60],
  ]);
  const rows = [
    { id: "c", top: 0, offset: 0 },
    { id: "a", top: 60, offset: -30 },
  ];

  expect(rowMotions(previous, rows)).toEqual([]);
});
