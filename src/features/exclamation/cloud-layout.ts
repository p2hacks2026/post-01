import CloudLayout from "d3-cloud";
import { randomLcg } from "d3-random";
import { MIN_FONT_SIZE_PX, type SizedWord } from "./word-cloud";

// カードの見出しと同じ書体で言葉の形を測る。読み込みは呼ぶ側で済ませておく
export const CLOUD_FONT_FAMILY = '"Noto Sans JP"';
const CLOUD_FONT_WEIGHT = 700;
// 同じ言葉と同じ前回の位置からは、いつも同じ配置になるように乱数の種を固定する
const RANDOM_SEED = 0.5;
// 入りきらない言葉は、この幅で小さくしながら置ける場所を探す
const SHRINK_STEP_PX = 4;
// 新しい言葉は中心から探し始め、大きい言葉ほど中心の近くに置く
const CENTER = { x: 0, y: 0 };

export type PlacedWord = {
  word: SizedWord;
  // カードの中心を原点にした、文字の横の中心とベースラインの位置
  x: number;
  y: number;
  fontSize: number;
};

// 言葉の位置を d3-cloud で決める。大きい言葉から順に、中心から渦巻き状に重ならない場所を探す。
// 前回も出ていた言葉は前回の位置から探すので、空いていれば同じ位置に残る。
// 指定の大きさで置けない言葉は、d3-cloud の README の例と同じように小さくしてから置き直す。
function candidateSizes(fontSize: number): number[] {
  const sizes: number[] = [];
  for (let size = fontSize; size > MIN_FONT_SIZE_PX; size -= SHRINK_STEP_PX) sizes.push(size);
  sizes.push(MIN_FONT_SIZE_PX);
  return sizes;
}

export function layoutWords(
  words: readonly SizedWord[],
  size: readonly [number, number],
  previous: ReadonlyMap<string, { x: number; y: number }>,
): PlacedWord[] {
  const layout = new CloudLayout().size(size).overflow(false).random(randomLcg(RANDOM_SEED));
  const placed: PlacedWord[] = [];
  for (const word of words.toSorted((a, b) => b.fontSize - a.fontSize)) {
    const start = previous.get(word.text) ?? CENTER;
    for (const fontSize of candidateSizes(word.fontSize)) {
      const sprite = layout.getSprite(word.label, {
        font: CLOUD_FONT_FAMILY,
        weight: CLOUD_FONT_WEIGHT,
        size: fontSize,
        padding: 6,
      });
      const result = sprite && layout.place(sprite, start);
      if (result) {
        placed.push({ word, x: result.x, y: result.y, fontSize: result.size });
        break;
      }
    }
  }
  return placed;
}
