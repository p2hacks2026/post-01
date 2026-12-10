import { expect, test } from "vitest";
import { placeExclamation } from "./exclamation-placement";

const landscape = 1440 / 808;
const portrait = 808 / 1440;

test("端の近くに置かれた「！」でも、点は置かれた位置から動かない", () => {
  for (const position of [
    { x: 0, y: 0 },
    { x: 1, y: 0.5 },
    { x: 1, y: 1 },
  ]) {
    for (const ratio of [landscape, portrait]) {
      expect(placeExclamation(position, ratio).dot).toEqual({
        left: `${position.x * 100}%`,
        top: `${position.y * 100}%`,
      });
    }
  }
});

test("点の上にキャラクターと名前が収まらないときだけ、それらを点の下に出す", () => {
  // 横長のスライドでは、点の中心から名前の上の端までの 152px が、スライドの高さ 808px に対する割合になる
  expect(placeExclamation({ x: 0.5, y: 151 / 808 }, landscape).below).toBe(true);
  expect(placeExclamation({ x: 0.5, y: 152 / 808 }, landscape).below).toBe(false);
  // 縦長のスライドでは、短い辺の幅に合わせて縮むので、高さに対する割合はもっと小さい
  expect(placeExclamation({ x: 0.5, y: 0.1 }, portrait).below).toBe(true);
  expect(placeExclamation({ x: 0.5, y: 0.11 }, portrait).below).toBe(false);
});
