import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { describe, expect, test } from "vitest";
import { countWords, wordSizeRatio } from "./word-cloud";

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
      ["10²で合ってる", 1],
      ["102で合ってる", 1],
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

describe("wordSizeRatio", () => {
  test("一番多い件数のとき1を返す", () => {
    expect(wordSizeRatio(5, 1, 5)).toBe(1);
  });

  test("一番少ない件数のとき0を返す", () => {
    expect(wordSizeRatio(1, 1, 5)).toBe(0);
  });

  test("件数が多いほど大きい値を返す", () => {
    expect(wordSizeRatio(3, 1, 5)).toBeGreaterThan(wordSizeRatio(2, 1, 5));
  });

  test("すべての言葉の件数が同じとき1を返す", () => {
    expect(wordSizeRatio(2, 2, 2)).toBe(1);
  });
});
