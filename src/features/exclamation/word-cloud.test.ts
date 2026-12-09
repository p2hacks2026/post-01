import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { describe, expect, test } from "vitest";
import {
  type CloudWord,
  countWords,
  fitWords,
  MAX_CLOUD_WORDS,
  type SizedWord,
  sizeWords,
} from "./word-cloud";

let nextId = 0;
function exclamation(
  text: string | null,
  kind: ExclamationKindId = "wa",
  overrides: Partial<Exclamation> = {},
): Exclamation {
  nextId += 1;
  return {
    id: String(nextId),
    slideNumber: 1,
    position: { x: 0.5, y: 0.5 },
    kind,
    text,
    username: null,
    sentAt: nextId,
    ...overrides,
  };
}

const colorOf = (id: ExclamationKindId) => EXCLAMATION_KINDS.find((kind) => kind.id === id)?.color;

describe("countWords", () => {
  test("「！」がないとき空の配列を返す", () => {
    expect(countWords([])).toEqual([]);
  });

  test("文章のない「！」は数えない", () => {
    expect(countWords([exclamation(null), exclamation("")])).toEqual([]);
  });

  test("空白だけの文章の「！」は数えない", () => {
    expect(countWords([exclamation(" 　 ")])).toEqual([]);
  });

  test("前後の空白が違うだけの文章を1つの言葉として数える", () => {
    const words = countWords([exclamation("すごい"), exclamation("  すごい　")]);
    expect(words).toHaveLength(1);
    expect(words[0]?.count).toBe(2);
  });

  test("全角と半角が違うだけの文章を1つの言葉として数える", () => {
    const words = countWords([
      exclamation("ＡＩ　１２３！"),
      exclamation("ai 123!"),
      exclamation("ﾅﾙﾎﾄﾞ"),
      exclamation("ナルホド"),
      exclamation("ナルホトﾞ"),
    ]);
    expect(words.map((word) => [word.text, word.count])).toEqual([
      ["ﾅﾙﾎﾄﾞ", 3],
      ["ＡＩ　１２３！", 2],
    ]);
  });

  test("上付き数字と通常の数字を含む文章は別々の言葉として数える", () => {
    const words = countWords([exclamation("10²で合ってる"), exclamation("102で合ってる")]);
    expect(words.map((word) => [word.text, word.count])).toEqual([
      ["102で合ってる", 1],
      ["10²で合ってる", 1],
    ]);
  });

  test("英字の大文字と小文字が違うだけの文章を1つの言葉として数える", () => {
    const words = countWords([exclamation("Good"), exclamation("GOOD"), exclamation("good")]);
    expect(words).toHaveLength(1);
    expect(words[0]?.count).toBe(3);
  });

  test("文章を語に分けない", () => {
    const words = countWords([exclamation("すごい 発表"), exclamation("すごい")]);
    expect(words.map((word) => word.count)).toEqual([1, 1]);
  });

  test("意味の近い言葉はまとめない", () => {
    const words = countWords([exclamation("すごい"), exclamation("すごっ")]);
    expect(words).toHaveLength(2);
  });

  test("言葉の文章は最初に届いた「！」の文章から前後の空白を取ったものにする", () => {
    const words = countWords([
      exclamation(" Good ", "wa", { sentAt: 2 }),
      exclamation("GOOD", "wa", { sentAt: 1 }),
    ]);
    expect(words[0]?.text).toBe("GOOD");
  });

  test("違うスライドに届いた同じ文章を1つの言葉として数える", () => {
    const words = countWords([
      exclamation("すごい", "wa", { slideNumber: 1 }),
      exclamation("すごい", "wa", { slideNumber: 3 }),
    ]);
    expect(words).toHaveLength(1);
    expect(words[0]?.count).toBe(2);
  });

  test("件数の多い順に並べる", () => {
    const words = countWords([
      exclamation("いいね"),
      exclamation("すごい"),
      exclamation("すごい"),
      exclamation("たしかに"),
      exclamation("すごい"),
      exclamation("たしかに"),
    ]);
    expect(words.map((word) => [word.text, word.count])).toEqual([
      ["すごい", 3],
      ["たしかに", 2],
      ["いいね", 1],
    ]);
  });

  test("件数が同じ言葉は、新しく届いた順に並べる", () => {
    const words = countWords([
      exclamation("いいね"),
      exclamation("すごい"),
      exclamation("たしかに"),
    ]);
    expect(words.map((word) => word.text)).toEqual(["たしかに", "すごい", "いいね"]);
  });

  test("件数が同じ言葉の新しさを、最初の「！」ではなく最後の「！」で比べる", () => {
    const words = countWords([
      exclamation("すごい"),
      exclamation("たしかに"),
      exclamation("たしかに"),
      exclamation("すごい"),
    ]);
    expect(words.map((word) => [word.text, word.count])).toEqual([
      ["すごい", 2],
      ["たしかに", 2],
    ]);
  });

  test("件数が同じ言葉の新しさを、配列の順ではなく届いた時刻で比べる", () => {
    const words = countWords([
      exclamation("すごい", "wa", { sentAt: 2 }),
      exclamation("たしかに", "wa", { sentAt: 1 }),
    ]);
    expect(words.map((word) => word.text)).toEqual(["すごい", "たしかに"]);
  });

  test("どれも違う文章が30件を超えて届いたとき、新しい30件が出す言葉に入る", () => {
    const words = countWords(
      Array.from({ length: MAX_CLOUD_WORDS + 10 }, (_, i) => exclamation(`コメント${i}`)),
    );
    const shown = sizeWords(words).map((word) => word.text);
    expect(shown[0]).toBe("コメント39");
    expect(shown.at(-1)).toBe("コメント10");
  });

  test("言葉の色を、付いた種類のうち一番多い種類の定義の色にする", () => {
    const words = countWords([
      exclamation("すごい", "naruhodo"),
      exclamation("すごい", "wa"),
      exclamation("すごい", "naruhodo"),
    ]);
    expect(words[0]?.kind).toBe("naruhodo");
    expect(words[0]?.color).toBe(colorOf("naruhodo"));
  });

  test("一番多い種類が同数のとき、新しく届いた種類の色にする", () => {
    const words = countWords([
      exclamation("すごい", "naichau", { sentAt: 1 }),
      exclamation("すごい", "atsui", { sentAt: 2 }),
      exclamation("すごい", "naichau", { sentAt: 3 }),
      exclamation("すごい", "atsui", { sentAt: 4 }),
    ]);
    expect(words[0]?.kind).toBe("atsui");
    expect(words[0]?.color).toBe(colorOf("atsui"));
  });

  test("同数のときの新しさを、配列の順ではなく届いた時刻で比べる", () => {
    const words = countWords([
      exclamation("すごい", "atsui", { sentAt: 4 }),
      exclamation("すごい", "naichau", { sentAt: 3 }),
      exclamation("すごい", "atsui", { sentAt: 1 }),
      exclamation("すごい", "naichau", { sentAt: 2 }),
    ]);
    expect(words[0]?.kind).toBe("atsui");
  });
});

function word(text: string, count: number): CloudWord {
  return { text, count, kind: "wa", color: "#000" };
}

describe("sizeWords", () => {
  test("件数の多い順に30語までを出す", () => {
    const words = Array.from({ length: MAX_CLOUD_WORDS + 5 }, (_, i) => word(`w${i}`, 100 - i));
    const sized = sizeWords(words);
    expect(MAX_CLOUD_WORDS).toBe(30);
    expect(sized).toHaveLength(30);
    expect(sized.at(-1)?.text).toBe("w29");
  });

  test("一番多い件数を64px、一番少ない件数を20pxにし、その間は件数に比例させる", () => {
    const sized = sizeWords([word("a", 5), word("b", 3), word("c", 1)]);
    expect(sized.map((w) => w.fontSize)).toEqual([64, 42, 20]);
  });

  test("件数がすべて同じとき、すべての言葉を範囲の中央の42pxにする", () => {
    const sized = sizeWords([word("a", 1), word("b", 1), word("c", 1)]);
    expect(sized.map((w) => w.fontSize)).toEqual([42, 42, 42]);
  });

  test("20文字までの文章はそのまま出す", () => {
    const text = "あ".repeat(20);
    expect(sizeWords([word(text, 1)])[0]?.label).toBe(text);
  });

  test("20文字を超える文章は19文字と省略記号にする", () => {
    const sized = sizeWords([word("あ".repeat(19) + "いう", 1)]);
    expect(sized[0]?.label).toBe(`${"あ".repeat(19)}…`);
    expect(sized[0]?.text).toBe(`${"あ".repeat(19)}いう`);
  });
});

// 文字の大きさ × 文字数の合計が capacity までの言葉を、渡された順に置く。置けない言葉が出たらそこで止める
function placeWithin(capacity: number) {
  return (sized: readonly SizedWord[]) => {
    let used = 0;
    const placed: SizedWord[] = [];
    for (const sizedWord of sized) {
      used += sizedWord.fontSize * [...sizedWord.label].length;
      if (used > capacity) break;
      placed.push(sizedWord);
    }
    return placed;
  };
}

describe("fitWords", () => {
  const longText = "発表の最初に見せてくれたデモの動きがなめらかで";
  const words = [
    word(longText, 8),
    word("すごい", 6),
    word("質問あります", 5),
    word("なるほど", 2),
    word("拍手", 1),
  ];

  test("全部の言葉が入るときは、件数どおりの大きさで出す", () => {
    const placed = fitWords(words, placeWithin(Number.POSITIVE_INFINITY));
    expect(placed.map((w) => w.fontSize)).toEqual(sizeWords(words).map((w) => w.fontSize));
  });

  test("入りきらないときは、件数の比を保ったまま全部の言葉を縮める", () => {
    const placed = fitWords(words, placeWithin(1300));
    expect(placed.map((w) => w.text)).toEqual(words.map((w) => w.text));
    expect(placed.map((w) => w.fontSize)).toEqual(sizeWords(words, 40).map((w) => w.fontSize));
  });

  test("一番大きい文字を40pxにしても入りきらないときは、件数の少ない言葉から出さない", () => {
    const placed = fitWords(words, placeWithin(1200));
    const shown = words.slice(0, 4);
    expect(placed.map((w) => w.text)).toEqual(shown.map((w) => w.text));
    expect(placed.map((w) => w.fontSize)).toEqual(sizeWords(shown, 40).map((w) => w.fontSize));
  });

  test("件数が同じ言葉が入りきらないときは、words の後ろの言葉から出さない", () => {
    const same = [word("あたらしい", 1), word("まんなか", 1), word("ふるい", 1)];
    const placed = fitWords(same, placeWithin(300));
    expect(placed.map((w) => w.text)).toEqual(["あたらしい", "まんなか"]);
  });

  test("件数の多い言葉を、件数の少ない言葉より小さくしない", () => {
    for (let capacity = 100; capacity <= 3000; capacity += 50) {
      const sizes = fitWords(words, placeWithin(capacity)).map((w) => w.fontSize);
      expect(sizes).toEqual(sizes.toSorted((a, b) => b - a));
    }
  });
});
