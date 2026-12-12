import CloudLayout from "d3-cloud";
import { randomLcg } from "d3-random";
import {
  type CloudWord,
  type FontSizeRange,
  fitWords,
  MAX_CLOUD_WORDS,
  maxFontSizeForArea,
  type SizedWord,
  truncate,
} from "./word-cloud";

// カードの見出しと同じ書体で言葉の形を測る。読み込みは呼ぶ側で済ませておく
export const CLOUD_FONT_FAMILY = '"Noto Sans JP"';
const CLOUD_FONT_WEIGHT = 700;
// 同じ言葉と同じ前回の位置からは、いつも同じ配置になるように乱数の種を固定する
const RANDOM_SEED = 0.5;
// 新しい言葉は中心から探し始め、大きい言葉ほど中心の近くに置く
const CENTER = { x: 0, y: 0 };

export type CloudLayoutStyle = FontSizeRange & { wordPadding: number };

export type PlacedWord = {
  word: SizedWord;
  // 省略記号で切ってよいときは、カードの幅に収まらない word.label をさらに切る
  label: string;
  // カードの中心を原点にした、文字の横の中心とベースラインの位置
  x: number;
  y: number;
  fontSize: number;
};

function getSprite(layout: CloudLayout, label: string, fontSize: number, padding: number) {
  return layout.getSprite(label, {
    font: CLOUD_FONT_FAMILY,
    weight: CLOUD_FONT_WEIGHT,
    size: fontSize,
    padding,
  });
}

// 1行でカードの幅に収まらない文章は、切ってよければ収まるまで切り、切れなければ null を返す
function fittedSprite(
  layout: CloudLayout,
  word: SizedWord,
  width: number,
  canTruncate: boolean,
  padding: number,
) {
  let sprite = getSprite(layout, word.label, word.fontSize, padding);
  if (sprite && sprite.width > width && !canTruncate) return null;
  let length = [...word.label].length;
  while (sprite && sprite.width > width) {
    // 幅の比で文字数を見積もり、収まらなければ1文字ずつ減らす
    length = Math.min(length - 1, Math.floor((length * width) / sprite.width) + 1);
    if (length < 2) return null;
    sprite = getSprite(layout, truncate(word.text, length), word.fontSize, padding);
  }
  return sprite;
}

// 言葉の形を描く canvas。配置のたびに作り直すと時間がかかるので使い回す
let spriteCanvas: HTMLCanvasElement | undefined;
const sharedCanvas = () => (spriteCanvas ??= document.createElement("canvas"));

// 言葉の位置を d3-cloud で決める。words の順に、中心から渦巻き状に重ならない場所を探す。
// 前回も出ていた言葉は前回の位置から探すので、空いていれば同じ位置に残る。
// 置けない言葉は飛ばし、置けた言葉を返す。大きさを変えて置き直すのは fitWords が行う。
// stopAtSkip が true なら、置けない言葉が出たところで止める
export function layoutWords(
  words: readonly SizedWord[],
  size: readonly [number, number],
  previous: ReadonlyMap<string, { x: number; y: number }>,
  canTruncate: (word: SizedWord) => boolean,
  stopAtSkip: boolean,
  wordPadding: number,
): PlacedWord[] {
  const layout = new CloudLayout()
    .canvas(sharedCanvas)
    .size(size)
    .overflow(false)
    .random(randomLcg(RANDOM_SEED));
  const placed: PlacedWord[] = [];
  for (const word of words) {
    const sprite = fittedSprite(layout, word, size[0], canTruncate(word), wordPadding);
    const result = sprite && layout.place(sprite, previous.get(word.text) ?? CENTER);
    if (!result) {
      if (stopAtSkip) break;
      continue;
    }
    placed.push({ word, label: result.text, x: result.x, y: result.y, fontSize: result.size });
  }
  return placed;
}

// words は countWords が返す並び。fitWords で大きさを決めながら、area の中に置けた言葉を返す
export function placeWords(
  words: readonly CloudWord[],
  area: readonly [number, number],
  style: CloudLayoutStyle,
  previous: ReadonlyMap<string, { x: number; y: number }>,
): PlacedWord[] {
  const maxFontSize = maxFontSizeForArea(area, style);
  return fitWords(
    words,
    (sized, canTruncate, stopAtSkip) =>
      layoutWords(sized, area, previous, canTruncate, stopAtSkip, style.wordPadding),
    { minFontSize: style.minFontSize, maxFontSize },
  );
}

// 言葉の形を測る前に、出す言葉の文字を含む書体を読み込む
export function loadCloudFont(words: readonly CloudWord[]): Promise<FontFace[]> {
  const text =
    words
      .slice(0, MAX_CLOUD_WORDS)
      .map((word) => word.text)
      .join("") || "あ";
  return document.fonts.load(`${CLOUD_FONT_WEIGHT} 16px ${CLOUD_FONT_FAMILY}`, text);
}
