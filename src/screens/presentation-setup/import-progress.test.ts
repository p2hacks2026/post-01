import { expect, test } from "vitest";
import { importProgressPercent } from "./import-progress";

test.each([
  ["0ページ", { total: 0, rendered: 0, uploaded: 0 }, 0],
  ["負のページ数", { total: -1, rendered: 0, uploaded: 0 }, 0],
  ["開始直後（0%）", { total: 40, rendered: 0, uploaded: 0 }, 0],
  ["描画だけ半分", { total: 40, rendered: 20, uploaded: 0 }, 25],
  ["描画と送信が途中", { total: 40, rendered: 20, uploaded: 10 }, 37],
  [
    "描画が終わり送信が残り1枚（切り上げで100にしない）",
    { total: 101, rendered: 101, uploaded: 100 },
    99,
  ],
  ["1ページの描画と送信が完了（100%）", { total: 1, rendered: 1, uploaded: 1 }, 100],
  ["全ページの描画と送信が完了（100%）", { total: 40, rendered: 40, uploaded: 40 }, 100],
  ["下限未満の値は0に収める", { total: 10, rendered: -5, uploaded: -2 }, 0],
  ["上限超えの値は100に収める", { total: 10, rendered: 15, uploaded: 12 }, 100],
])("%s のとき %i%% になる", (_label, progress, expected) => {
  expect(importProgressPercent(progress)).toBe(expected);
});
