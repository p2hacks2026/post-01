import type { Exclamation, ExclamationWords } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { scaleLinear } from "d3-scale";

// 「みんなの注目！」のワードクラウドに出す言葉。範囲と色は #138、数え方は #191 で決めた
export type CloudWord = {
  // サーバーが「！」の文章から取り出して保存した言葉の表記。発表の中で重ならない
  text: string;
  // その言葉を含むコメントの件数
  count: number;
  // 言葉に付いた種類のうち一番多い種類。同数なら新しく届いた種類
  kind: ExclamationKindId;
  color: string;
};

type Tally = {
  text: string;
  count: number;
  // 最後に届いた「！」が、届いた順で何番目か
  lastOrder: number;
  kinds: Map<ExclamationKindId, { count: number; lastOrder: number }>;
};

// 一覧で取った言葉と WebSocket で届いた言葉には、同じ「！」のものが入ることがある
export function addExclamationWords(
  current: readonly ExclamationWords[],
  incoming: readonly ExclamationWords[],
): ExclamationWords[] {
  return [...new Map([...current, ...incoming].map((item) => [item.exclamationId, item])).values()];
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

// 発表のすべての「！」を、保存した言葉で数える。スライドでは絞らない。
// 1つのコメントに同じ言葉が何度あっても1件と数える。言葉をまだ取り出していない「！」は数えない
export function countWords(
  exclamations: readonly Exclamation[],
  exclamationWords: readonly ExclamationWords[],
): CloudWord[] {
  const wordsOf = new Map(exclamationWords.map((item) => [item.exclamationId, item.words]));
  // 届いた順に並べる。sort は安定なので、時刻が同じなら配列の順を保つ
  const arrived = exclamations.toSorted((a, b) => a.sentAt - b.sentAt);
  const tallies = new Map<string, Tally>();

  arrived.forEach((exclamation, order) => {
    const words = new Map((wordsOf.get(exclamation.id) ?? []).map((word) => [word.id, word]));
    for (const { id, text } of words.values()) {
      let tally = tallies.get(id);
      if (!tally) {
        tally = { text, count: 0, lastOrder: order, kinds: new Map() };
        tallies.set(id, tally);
      }
      tally.count += 1;
      tally.lastOrder = order;
      const kind = tally.kinds.get(exclamation.kind) ?? { count: 0, lastOrder: order };
      tally.kinds.set(exclamation.kind, { count: kind.count + 1, lastOrder: order });
    }
  });

  // 件数が同じ言葉は、最後の「！」が新しく届いた順に並べる。
  // コメントが重ならないときも、新しいコメントが届くたびに出す言葉が入れ替わる
  return [...tallies.values()]
    .toSorted((a, b) => b.count - a.count || b.lastOrder - a.lastOrder)
    .map(({ text, count, kinds }) => {
      const kind = topKind(kinds);
      return { text, count, kind, color: colorOf(kind) };
    });
}

// ワードクラウドに出す言葉の数。countWords の並びの先頭から選ぶ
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

// 文章が length 文字を超えるときは、length - 1 文字と省略記号にする
export function truncate(text: string, length: number): string {
  const chars = [...text];
  if (chars.length <= length) return text;
  return `${chars.slice(0, length - 1).join("")}…`;
}

// words は countWords が返す並び。先頭の30語を選び、件数を文字の大きさに直線で割り当てる。
// 件数がすべて同じときは d3-scale の決まりどおり、範囲の中央の大きさにする。
export function sizeWords(
  words: readonly CloudWord[],
  maxFontSize: number = MAX_FONT_SIZE_PX,
): SizedWord[] {
  const shown = words.slice(0, MAX_CLOUD_WORDS);
  const counts = shown.map((word) => word.count);
  const fontSize = scaleLinear()
    .domain([Math.min(...counts), Math.max(...counts)])
    .range([MIN_FONT_SIZE_PX, maxFontSize]);
  return shown.map((word) => ({
    ...word,
    label: truncate(word.text, MAX_LABEL_LENGTH),
    fontSize: fontSize(word.count),
  }));
}

// 全部の言葉が入りきらないときに、一番大きい文字を小さくしていく幅
const SHRINK_STEP_PX = 4;
// 一番大きい文字は、一番小さい文字の2倍までしか小さくしない。件数の差が大きさで見えるようにするため
const MIN_SHRUNK_MAX_FONT_SIZE_PX = MIN_FONT_SIZE_PX * 2;

// カードに入る大きさで言葉を置く。words は countWords が返す並び。
// place は渡された順に言葉を置き、置けない言葉は飛ばして、置けた言葉を返す。
// truncateToFit が false のとき、place は1行でカードの幅に収まらない言葉を置けない言葉として扱う。
// 全部の言葉が入りきらないときは、一番大きい文字を 4px ずつ 40px まで小さくし、全部の言葉を同じ割合で縮める。
// 40px のときだけ truncateToFit を true にし、幅に収まらない言葉は省略記号で切って置かせる。
// それでも入りきらないときは、40px で置けた言葉だけを残し、残った言葉で大きさを決め直す。
// どちらの場合も大きさは件数で決まるので、件数の多い言葉が少ない言葉より小さくなることはない。
export function fitWords<P extends { word: CloudWord }>(
  words: readonly CloudWord[],
  place: (sized: readonly SizedWord[], truncateToFit: boolean) => P[],
): P[] {
  let shown: readonly CloudWord[] = words.slice(0, MAX_CLOUD_WORDS);
  for (;;) {
    let placed: P[] = [];
    for (let max = MAX_FONT_SIZE_PX; max >= MIN_SHRUNK_MAX_FONT_SIZE_PX; max -= SHRINK_STEP_PX) {
      placed = place(sizeWords(shown, max), max - SHRINK_STEP_PX < MIN_SHRUNK_MAX_FONT_SIZE_PX);
      if (placed.length === shown.length) return placed;
    }
    shown = placed.map((p) => p.word);
  }
}
