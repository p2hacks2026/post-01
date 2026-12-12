import { expect, test } from "vitest";
import { textlessLaneMotions } from "./textless-lane-motions";

test("別種類が先頭に入ると、新しい先頭は enter、既存グループは右方向への slide になる", () => {
  const previous = new Map([
    ["k1", { left: 0, count: 3 }],
    ["o1", { left: 120, count: 1 }],
  ]);
  const chips = [
    { id: "a1", left: 0, offset: 0, count: 1 },
    { id: "k1", left: 120, offset: 0, count: 3 },
    { id: "o1", left: 170, offset: 0, count: 1 },
  ];

  expect(textlessLaneMotions(previous, chips)).toEqual([
    { id: "a1", kind: "enter" },
    { id: "k1", kind: "slide", from: -120 },
    { id: "o1", kind: "slide", from: -50 },
  ]);
});

test("同じ種類が連続して件数が増えると、先頭は bump になり、幅が広がって右へずれた後続だけ slide になる", () => {
  const previous = new Map([
    ["k1", { left: 0, count: 1 }],
    ["o1", { left: 120, count: 1 }],
  ]);
  const chips = [
    { id: "k1", left: 0, offset: 0, count: 2 },
    { id: "o1", left: 136, offset: 0, count: 1 },
  ];

  expect(textlessLaneMotions(previous, chips)).toEqual([
    { id: "k1", kind: "bump" },
    { id: "o1", kind: "slide", from: -16 },
  ]);
});

test("スライドの途中で次の新着が入ったときは、いま見えている位置から右へ動かし直す", () => {
  const previous = new Map([
    ["a1", { left: 0, count: 1 }],
    ["k1", { left: 120, count: 3 }],
  ]);
  // k1 は 120 へ向かう途中で offset = -40（見た目 80）にいたところ、新着で 160 へ押し出された
  const chips = [
    { id: "w1", left: 0, offset: 0, count: 1 },
    { id: "a1", left: 120, offset: 0, count: 1 },
    { id: "k1", left: 160, offset: -40, count: 3 },
  ];

  expect(textlessLaneMotions(previous, chips)).toContainEqual({
    id: "k1",
    kind: "slide",
    from: -80,
  });
});

test("位置が変わらない場合や左方向へ戻る場合はスライドを付けない", () => {
  const previous = new Map([
    ["k1", { left: 0, count: 3 }],
    ["o1", { left: 140, count: 1 }],
    ["w1", { left: 180, count: 2 }],
  ]);
  const chips = [
    { id: "k1", left: 0, offset: 0, count: 3 },
    { id: "o1", left: 140, offset: -10, count: 1 },
    { id: "w1", left: 160, offset: 0, count: 2 },
  ];

  expect(textlessLaneMotions(previous, chips)).toEqual([]);
});

test("アニメーションの途中で中身が変わらない再描画が起きても動きを付け直さない", () => {
  const previous = new Map([
    ["a1", { left: 0, count: 2 }],
    ["k1", { left: 120, count: 3 }],
  ]);
  const chips = [
    { id: "a1", left: 0, offset: 0, count: 2 },
    { id: "k1", left: 120, offset: -64, count: 3 },
  ];

  expect(textlessLaneMotions(previous, chips)).toEqual([]);
});
