import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { scaleLinear } from "d3-scale";

// 「みんなの注目！」のワードクラウドに出す言葉。数え方、範囲、色は #138 で決めた
export type CloudWord = {
  // 同じ言葉のうち、最初に届いた「！」の文章から前後の空白を取ったもの
  text: string;
  count: number;
  // 言葉に付いた種類のうち一番多い種類。同数なら新しく届いた種類
  kind: ExclamationKindId;
  color: string;
};

type Tally = {
  text: string;
  count: number;
  kinds: Map<ExclamationKindId, { count: number; lastOrder: number }>;
};

// 全角空白・全角ASCII・半角カナと句読点の幅を揃える。濁点・半濁点はカタカナと一緒に変換する。
const WIDTH_VARIANTS = /[\u3099-\u309aァ-ヺ\u3000\uff01-\uff5e\uff61-\uff9f]+/gu;

function normalize(text: string): string {
  return text
    .replace(WIDTH_VARIANTS, (part) => part.normalize("NFKC"))
    .replace(/[A-Z]/g, (letter) => letter.toLowerCase());
}

function topKind(kinds: Tally["kinds"]): ExclamationKindId {
  let top: { id: ExclamationKindId; count: number; lastOrder: number } | null = null;
  for (const [id, { count, lastOrder }] of kinds) {
    if (!top || count > top.count || (count === top.count && lastOrder > top.lastOrder)) {
      top = { id, count, lastOrder };
    }
  }
  if (!top) throw new Error("言葉に種類が1つもない");
  return top.id;
}

function colorOf(kind: ExclamationKindId): string {
  const found = EXCLAMATION_KINDS.find((definition) => definition.id === kind);
  if (!found) throw new Error(`定義にない種類: ${kind}`);
  return found.color;
}

// 発表のすべての「！」を数える。スライドでは絞らない
export function countWords(exclamations: readonly Exclamation[]): CloudWord[] {
  // 届いた順に並べる。sort は安定なので、時刻が同じなら配列の順を保つ
  const arrived = exclamations.toSorted((a, b) => a.sentAt - b.sentAt);
  const tallies = new Map<string, Tally>();

  arrived.forEach((exclamation, order) => {
    const text = exclamation.text?.trim();
    if (!text) return;
    const key = normalize(text);
    let tally = tallies.get(key);
    if (!tally) {
      tally = { text, count: 0, kinds: new Map() };
      tallies.set(key, tally);
    }
    tally.count += 1;
    const kind = tally.kinds.get(exclamation.kind) ?? { count: 0, lastOrder: order };
    tally.kinds.set(exclamation.kind, { count: kind.count + 1, lastOrder: order });
  });

  // Map は最初に届いた順を保つので、件数が同じ言葉は最初に届いた順に並ぶ
  return [...tallies.values()]
    .map(({ text, count, kinds }) => {
      const kind = topKind(kinds);
      return { text, count, kind, color: colorOf(kind) };
    })
    .toSorted((a, b) => b.count - a.count);
}

// ワードクラウドに出す言葉の数。件数の多い順に選ぶ
export const MAX_CLOUD_WORDS = 30;

export const MIN_FONT_SIZE_PX = 20;
const MAX_FONT_SIZE_PX = 64;
// 一番小さい文字で1行がカードの幅に収まる文字数。超えた分は省略記号にする
const MAX_LABEL_LENGTH = 20;

// ワードクラウドに出す言葉と、その文字の大きさ
export type SizedWord = CloudWord & {
  // カードに出す文章。長い文章は省略記号で切る
  label: string;
  fontSize: number;
};

function truncate(text: string): string {
  const chars = [...text];
  if (chars.length <= MAX_LABEL_LENGTH) return text;
  return `${chars.slice(0, MAX_LABEL_LENGTH - 1).join("")}…`;
}

// words は countWords が返す件数の降順。先頭の30語を選び、件数を文字の大きさに直線で割り当てる。
// 件数がすべて同じときは d3-scale の決まりどおり、範囲の中央の大きさにする。
export function sizeWords(words: readonly CloudWord[]): SizedWord[] {
  const shown = words.slice(0, MAX_CLOUD_WORDS);
  const counts = shown.map((word) => word.count);
  const fontSize = scaleLinear()
    .domain([Math.min(...counts), Math.max(...counts)])
    .range([MIN_FONT_SIZE_PX, MAX_FONT_SIZE_PX]);
  return shown.map((word) => ({
    ...word,
    label: truncate(word.text),
    fontSize: fontSize(word.count),
  }));
}
