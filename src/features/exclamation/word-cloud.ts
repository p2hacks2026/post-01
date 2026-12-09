import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";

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

// 言葉を置く場所の並び。null は、出ていた言葉が消えて空いた場所
export type CloudSlots = readonly (CloudWord | null)[];

// 件数の多い順に limit 語を選び、場所に割り当てる。words は countWords が返す件数の降順。
// 前から出ている言葉は場所を変えず、新しい言葉は一番前の空いた場所に足す。
export function placeWords(
  previous: CloudSlots,
  words: readonly CloudWord[],
  limit = MAX_CLOUD_WORDS,
): (CloudWord | null)[] {
  const shown = new Map(words.slice(0, limit).map((word) => [word.text, word]));
  const slots = previous.map((slot) => {
    const word = slot && shown.get(slot.text);
    if (!word) return null;
    shown.delete(word.text);
    return word;
  });
  // 残りは新しい言葉。件数の多い順に、前の空いた場所から埋める
  for (const word of shown.values()) {
    const empty = slots.indexOf(null);
    if (empty === -1) slots.push(word);
    else slots[empty] = word;
  }
  while (slots.length > 0 && slots.at(-1) === null) slots.pop();
  return slots;
}

// 言葉の大きさを、一番少ない件数で0、一番多い件数で1になる割合で返す
export function wordSizeRatio(count: number, minCount: number, maxCount: number): number {
  if (maxCount === minCount) return 1;
  return (count - minCount) / (maxCount - minCount);
}
