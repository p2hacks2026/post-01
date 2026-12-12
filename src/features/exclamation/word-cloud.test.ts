import type { Exclamation, ExclamationWords } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { describe, expect, test } from "vitest";
import {
  addExclamationWords,
  type CloudWord,
  countWords,
  type FontSizeRange,
  fitWords,
  MAX_CLOUD_WORDS,
  maxFontSizeForArea,
  type SizedWord,
  sizeWords,
  truncate,
} from "./word-cloud";

// words が null の「！」は、まだ言葉を取り出していない
type Sent = { exclamation: Exclamation; words: string[] | null };

let nextId = 0;
function sent(
  words: string[] | null,
  kind: ExclamationKindId = "wa",
  overrides: Partial<Exclamation> = {},
): Sent {
  nextId += 1;
  return {
    exclamation: {
      id: String(nextId),
      slideNumber: 1,
      position: { x: 0.5, y: 0.5 },
      kind,
      text: words?.join(" ") ?? "取り出す前の文章",
      username: null,
      sentAt: nextId,
      ...overrides,
    },
    words,
  };
}

// 言葉の ID は表記から作る
function count(items: readonly Sent[]): CloudWord[] {
  return countWords(
    items.map((item) => item.exclamation),
    items.flatMap(({ exclamation, words }) =>
      words === null
        ? []
        : [
            {
              exclamationId: exclamation.id,
              words: words.map((text) => ({ id: `id-${text}`, text })),
            },
          ],
    ),
  );
}

const colorOf = (id: ExclamationKindId) => EXCLAMATION_KINDS.find((kind) => kind.id === id)?.color;

describe("countWords", () => {
  test("「！」がないとき空の配列を返す", () => {
    expect(countWords([], [])).toEqual([]);
  });

  test("文章のない「！」は数えない", () => {
    expect(count([sent(null, "wa", { text: null })])).toEqual([]);
  });

  test("言葉をまだ取り出していない「！」は数えない", () => {
    const words = count([sent(["すごい"]), sent(null)]);
    expect(words.map((word) => [word.text, word.count])).toEqual([["すごい", 1]]);
  });

  test("言葉を含むコメントの件数で数え、1つのコメントから取り出した言葉はそれぞれ数える", () => {
    const words = count([sent(["UIきれい", "重そう"]), sent(["重そう"])]);
    expect(words.map((word) => [word.text, word.count])).toEqual([
      ["重そう", 2],
      ["UIきれい", 1],
    ]);
  });

  test("1つのコメントに同じ言葉が2回あっても1件と数える", () => {
    const words = count([sent(["いいね", "いいね"]), sent(["すごい"])]);
    expect(words.map((word) => [word.text, word.count])).toEqual([
      ["すごい", 1],
      ["いいね", 1],
    ]);
  });

  test("1文字の言葉も数える", () => {
    const words = count([sent(["草"]), sent(["草"])]);
    expect(words.map((word) => [word.text, word.count])).toEqual([["草", 2]]);
  });

  test("同じ ID の言葉を、文章が違うコメントでも1つの言葉として数える", () => {
    const words = countWords(
      [sent(["おじかわいい"]).exclamation, sent(["おじ可愛い"]).exclamation],
      [
        { exclamationId: String(nextId - 1), words: [{ id: "oji", text: "おじかわいい" }] },
        { exclamationId: String(nextId), words: [{ id: "oji", text: "おじかわいい" }] },
      ],
    );
    expect(words.map((word) => [word.text, word.count])).toEqual([["おじかわいい", 2]]);
  });

  test("違うスライドに届いた同じ言葉を1つの言葉として数える", () => {
    const words = count([
      sent(["すごい"], "wa", { slideNumber: 1 }),
      sent(["すごい"], "wa", { slideNumber: 3 }),
    ]);
    expect(words).toHaveLength(1);
    expect(words[0]?.count).toBe(2);
  });

  test("件数の多い順に並べる", () => {
    const words = count([
      sent(["天才"]),
      sent(["すごい"]),
      sent(["すごい"]),
      sent(["たしかに"]),
      sent(["すごい"]),
      sent(["たしかに"]),
    ]);
    expect(words.map((word) => [word.text, word.count])).toEqual([
      ["すごい", 3],
      ["たしかに", 2],
      ["天才", 1],
    ]);
  });

  test("件数が同じ言葉は、新しく届いた順に並べる", () => {
    const words = count([sent(["天才"]), sent(["すごい"]), sent(["たしかに"])]);
    expect(words.map((word) => word.text)).toEqual(["たしかに", "すごい", "天才"]);
  });

  test("件数が同じ言葉の新しさを、最初の「！」ではなく最後の「！」で比べる", () => {
    const words = count([
      sent(["すごい"]),
      sent(["たしかに"]),
      sent(["たしかに"]),
      sent(["すごい"]),
    ]);
    expect(words.map((word) => [word.text, word.count])).toEqual([
      ["すごい", 2],
      ["たしかに", 2],
    ]);
  });

  test("件数が同じ言葉の新しさを、配列の順ではなく届いた時刻で比べる", () => {
    const words = count([
      sent(["すごい"], "wa", { sentAt: 2 }),
      sent(["たしかに"], "wa", { sentAt: 1 }),
    ]);
    expect(words.map((word) => word.text)).toEqual(["すごい", "たしかに"]);
  });

  test("どれも違う言葉が30件を超えて届いたとき、新しい30件が出す言葉に入る", () => {
    const words = count(Array.from({ length: MAX_CLOUD_WORDS + 10 }, (_, i) => sent([`word${i}`])));
    const shown = sizeWords(words, { minFontSize: 20, maxFontSize: 64 }).map((word) => word.text);
    expect(shown[0]).toBe("word39");
    expect(shown.at(-1)).toBe("word10");
  });

  test("言葉の色を、付いた種類のうち一番多い種類の定義の色にする", () => {
    const words = count([
      sent(["すごい"], "naruhodo"),
      sent(["すごい"], "wa"),
      sent(["すごい"], "naruhodo"),
    ]);
    expect(words[0]?.kind).toBe("naruhodo");
    expect(words[0]?.color).toBe(colorOf("naruhodo"));
  });

  test("一番多い種類が同数のとき、新しく届いた種類の色にする", () => {
    const words = count([
      sent(["すごい"], "naichau", { sentAt: 1 }),
      sent(["すごい"], "atsui", { sentAt: 2 }),
      sent(["すごい"], "naichau", { sentAt: 3 }),
      sent(["すごい"], "atsui", { sentAt: 4 }),
    ]);
    expect(words[0]?.kind).toBe("atsui");
    expect(words[0]?.color).toBe(colorOf("atsui"));
  });

  test("同数のときの新しさを、配列の順ではなく届いた時刻で比べる", () => {
    const words = count([
      sent(["すごい"], "atsui", { sentAt: 4 }),
      sent(["すごい"], "naichau", { sentAt: 3 }),
      sent(["すごい"], "atsui", { sentAt: 1 }),
      sent(["すごい"], "naichau", { sentAt: 2 }),
    ]);
    expect(words[0]?.kind).toBe("atsui");
  });
});

describe("addExclamationWords", () => {
  test("一覧と WebSocket の両方で届いた「！」の言葉を1つにする", () => {
    const first: ExclamationWords = { exclamationId: "a", words: [{ id: "w1", text: "すごい" }] };
    const second: ExclamationWords = { exclamationId: "b", words: [{ id: "w2", text: "草" }] };
    expect(addExclamationWords([first], [first, second])).toEqual([first, second]);
  });
});

function word(text: string, count: number): CloudWord {
  return { text, count, kind: "wa", color: "#000" };
}

const PRESENTER_RANGE: FontSizeRange = { minFontSize: 20, maxFontSize: 64 };
const REVIEW_RANGE: FontSizeRange = { minFontSize: 20, maxFontSize: 112 };

describe("sizeWords", () => {
  test("件数の多い順に30語までを出す", () => {
    const words = Array.from({ length: MAX_CLOUD_WORDS + 5 }, (_, i) => word(`w${i}`, 100 - i));
    const sized = sizeWords(words, PRESENTER_RANGE);
    expect(MAX_CLOUD_WORDS).toBe(30);
    expect(sized).toHaveLength(30);
    expect(sized.at(-1)?.text).toBe("w29");
  });

  test("一番多い件数を64px、一番少ない件数を20pxにし、その間は件数に比例させる", () => {
    const sized = sizeWords([word("a", 5), word("b", 3), word("c", 1)], PRESENTER_RANGE);
    expect(sized.map((w) => w.fontSize)).toEqual([64, 42, 20]);
  });

  test("振り返り画面の範囲（20px〜112px）で件数に比例させる", () => {
    const sized = sizeWords([word("a", 5), word("b", 3), word("c", 1)], REVIEW_RANGE);
    expect(sized.map((w) => w.fontSize)).toEqual([112, 66, 20]);
  });

  test("件数がすべて同じとき、すべての言葉を範囲の中央の大きさにする", () => {
    const presenterSized = sizeWords([word("a", 1), word("b", 1), word("c", 1)], PRESENTER_RANGE);
    expect(presenterSized.map((w) => w.fontSize)).toEqual([42, 42, 42]);
    const reviewSized = sizeWords([word("a", 1), word("b", 1), word("c", 1)], REVIEW_RANGE);
    expect(reviewSized.map((w) => w.fontSize)).toEqual([66, 66, 66]);
  });

  test("一番小さい文字の大きさを渡すと、一番少ない件数をその大きさにし、件数の多い言葉ほど大きくする", () => {
    const sized = sizeWords([word("a", 5), word("b", 3), word("c", 1)], {
      minFontSize: 16,
      maxFontSize: 64,
    });
    expect(sized.map((w) => w.fontSize)).toEqual([64, 40, 16]);
  });

  test("20文字までの文章はそのまま出す", () => {
    const text = "あ".repeat(20);
    expect(sizeWords([word(text, 1)], PRESENTER_RANGE)[0]?.label).toBe(text);
  });

  test("20文字を超える文章は19文字と省略記号にする", () => {
    const sized = sizeWords([word("あ".repeat(19) + "いう", 1)], PRESENTER_RANGE);
    expect(sized[0]?.label).toBe(`${"あ".repeat(19)}…`);
    expect(sized[0]?.text).toBe(`${"あ".repeat(19)}いう`);
  });
});

describe("maxFontSizeForArea", () => {
  test("十分に広い領域では上限の maxFontSize で止まる", () => {
    expect(maxFontSizeForArea([1038, 308], REVIEW_RANGE)).toBe(112);
    expect(maxFontSizeForArea([1518, 500], REVIEW_RANGE)).toBe(112);
    expect(maxFontSizeForArea([438, 205], PRESENTER_RANGE)).toBe(64);
    expect(maxFontSizeForArea([370, 180], PRESENTER_RANGE)).toBe(64);
    expect(maxFontSizeForArea([286, 205], PRESENTER_RANGE)).toBe(64);
  });

  test("領域の幅や高さが狭いときは、4px 刻みで上限を下げる", () => {
    expect(maxFontSizeForArea([320, 308], REVIEW_RANGE)).toBe(80);
    expect(maxFontSizeForArea([316, 308], REVIEW_RANGE)).toBe(76);
    expect(maxFontSizeForArea([1038, 200], REVIEW_RANGE)).toBe(72);
  });

  test("領域がとても狭いときは、一番小さい文字の2倍の下限で止まる", () => {
    expect(maxFontSizeForArea([160, 308], REVIEW_RANGE)).toBe(40);
    expect(maxFontSizeForArea([100, 80], REVIEW_RANGE)).toBe(40);
    expect(maxFontSizeForArea([0, 0], PRESENTER_RANGE)).toBe(40);
  });
});

// 文字の大きさ × 文字数の合計が capacity までの言葉を、渡された順に置く。
// 入らない言葉は飛ばし、stopAtSkip が true ならそこで止める
function placeWithin(capacity: number) {
  return (
    sized: readonly SizedWord[],
    _canTruncate: (word: SizedWord) => boolean,
    stopAtSkip: boolean,
  ) => {
    let used = 0;
    const placed: { word: SizedWord }[] = [];
    for (const sizedWord of sized) {
      const area = sizedWord.fontSize * [...sizedWord.label].length;
      if (used + area > capacity) {
        if (stopAtSkip) break;
        continue;
      }
      used += area;
      placed.push({ word: sizedWord });
    }
    return placed;
  };
}

function fit(
  words: readonly CloudWord[],
  capacity: number,
  range: FontSizeRange = PRESENTER_RANGE,
): SizedWord[] {
  return fitWords(words, placeWithin(capacity), range).map((placed) => placed.word);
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
    const placed = fit(words, Number.POSITIVE_INFINITY);
    expect(placed.map((w) => w.fontSize)).toEqual(
      sizeWords(words, PRESENTER_RANGE).map((w) => w.fontSize),
    );
  });

  test("入りきらないときは、件数の比を保ったまま全部の言葉を縮める", () => {
    const placed = fit(words, 1300);
    expect(placed.map((w) => w.text)).toEqual(words.map((w) => w.text));
    expect(placed.map((w) => w.fontSize)).toEqual(
      sizeWords(words, { minFontSize: 20, maxFontSize: 40 }).map((w) => w.fontSize),
    );
  });

  test("一番大きい文字を40pxにしても入りきらないときは、入らない言葉を出さず、残った言葉で大きさを決め直す", () => {
    const placed = fit(words, 1200);
    const shown = words.slice(0, 4);
    expect(placed.map((w) => w.text)).toEqual(shown.map((w) => w.text));
    expect(placed.map((w) => w.fontSize)).toEqual(
      sizeWords(shown, { minFontSize: 20, maxFontSize: 40 }).map((w) => w.fontSize),
    );
  });

  test("一番小さい文字を16pxにすると、一番大きい文字は32pxまで縮める", () => {
    const tried: number[] = [];
    fitWords(
      words,
      (sized) => {
        tried.push(Math.max(...sized.map((w) => w.fontSize)));
        return sized.slice(0, 2).map((w) => ({ word: w }));
      },
      { minFontSize: 16, maxFontSize: 64 },
    );
    expect(tried).toEqual([64, 60, 56, 52, 48, 44, 40, 36, 32, 64]);
  });

  test("振り返り画面の上限112pxから入りきるまで4pxずつ下げる", () => {
    const tried: number[] = [];
    fitWords(
      words,
      (sized) => {
        tried.push(Math.max(...sized.map((w) => w.fontSize)));
        return sized.length > 0 && Math.max(...sized.map((w) => w.fontSize)) <= 96
          ? sized.map((w) => ({ word: w }))
          : sized.slice(0, 2).map((w) => ({ word: w }));
      },
      REVIEW_RANGE,
    );
    expect(tried).toEqual([112, 108, 104, 100, 96]);
  });

  test("maxFontSize が下限より小さく渡されても、一番小さい文字の2倍を下回らない", () => {
    const tried: number[] = [];
    fitWords(
      words,
      (sized) => {
        tried.push(Math.max(...sized.map((w) => w.fontSize)));
        return sized.map((w) => ({ word: w }));
      },
      { minFontSize: 20, maxFontSize: 24 },
    );
    expect(tried).toEqual([40]);
  });

  test("一番大きい文字を下限まで下げた試しでだけ、置けない言葉で止めないように place に伝える", () => {
    const tried: [number, boolean][] = [];
    fitWords(
      words,
      (sized, _canTruncate, stopAtSkip) => {
        tried.push([Math.max(...sized.map((w) => w.fontSize)), stopAtSkip]);
        return sized.slice(0, 2).map((w) => ({ word: w }));
      },
      { minFontSize: 16, maxFontSize: 64 },
    );
    expect(tried).toEqual([
      ...[64, 60, 56, 52, 48, 44, 40, 36].map((max) => [max, true]),
      [32, false],
      [64, true],
    ]);
  });

  test("置けない言葉を飛ばして、次の順の言葉を出す", () => {
    const unplaceable = [word("置けない", 3), word("すごい", 2), word("拍手", 1)];
    const placed = fitWords(
      unplaceable,
      (sized) => sized.filter((w) => w.text !== "置けない").map((w) => ({ word: w })),
      PRESENTER_RANGE,
    ).map((p) => p.word);
    const shown = unplaceable.slice(1);
    expect(placed.map((w) => w.text)).toEqual(shown.map((w) => w.text));
    expect(placed.map((w) => w.fontSize)).toEqual(
      sizeWords(shown, PRESENTER_RANGE).map((w) => w.fontSize),
    );
  });

  test("長くて入らない言葉を飛ばして、それより後ろの短い言葉を出す", () => {
    const placed = fit([word("あ".repeat(20), 1), word("すごい", 1), word("拍手", 1)], 300);
    expect(placed.map((w) => w.text)).toEqual(["すごい", "拍手"]);
  });

  test("件数が同じ言葉が入りきらないときは、words の後ろの言葉から出さない", () => {
    const same = [word("あたらしい", 1), word("まんなか", 1), word("ふるい", 1)];
    const placed = fit(same, 300);
    expect(placed.map((w) => w.text)).toEqual(["あたらしい", "まんなか"]);
  });

  // 文字の大きさ × 文字数を1行の幅とし、width を超える言葉は、切ってよいときだけ収まる文字数で切って置く
  function placeInLine(width: number, calls: number[] = []) {
    return (sized: readonly SizedWord[], canTruncate: (word: SizedWord) => boolean) => {
      calls.push(Math.max(...sized.map((w) => w.fontSize)));
      return sized.flatMap((sizedWord) => {
        const length = Math.floor(width / sizedWord.fontSize);
        if ([...sizedWord.label].length <= length) return [{ word: sizedWord }];
        return canTruncate(sizedWord)
          ? [{ word: { ...sizedWord, label: truncate(sizedWord.text, length) } }]
          : [];
      });
    };
  }

  test("幅に収まらない言葉があるときは、省略記号で切らずに全体を小さくして置く", () => {
    const long = [word("数理モデリング", 8), word("すごい", 1), word("草", 1)];
    const calls: number[] = [];

    const placed = fitWords(long, placeInLine(440, calls), PRESENTER_RANGE).map((p) => p.word);

    expect(placed.map((w) => w.label)).toEqual(["数理モデリング", "すごい", "草"]);
    expect(placed.map((w) => w.fontSize)).toEqual(
      sizeWords(long, { minFontSize: 20, maxFontSize: 60 }).map((w) => w.fontSize),
    );
    expect(calls).toEqual([64, 60]);
  });

  test("一番大きい文字を40pxにしても幅に収まらない言葉だけを、省略記号で切る", () => {
    const longText = "あ".repeat(12);
    const long = [word(longText, 8), word("すごい", 1)];
    const calls: number[] = [];

    const placed = fitWords(long, placeInLine(440, calls), PRESENTER_RANGE).map((p) => p.word);

    expect(placed.map((w) => [w.label, w.fontSize])).toEqual([
      [`${"あ".repeat(10)}…`, 40],
      ["すごい", 20],
    ]);
    expect(calls).toEqual([64, 60, 56, 52, 48, 44, 40]);
  });

  test("一番小さい文字の言葉が幅に収まらないときは、全体を小さくせずにその言葉だけを切る", () => {
    const long = [word("すごい", 8), word("あ".repeat(20), 1)];
    const calls: number[] = [];

    const placed = fitWords(long, placeInLine(300, calls), PRESENTER_RANGE).map((p) => p.word);

    expect(placed.map((w) => [w.label, w.fontSize])).toEqual([
      ["すごい", 64],
      [`${"あ".repeat(14)}…`, 20],
    ]);
    expect(calls).toEqual([64]);
  });

  test("一番小さい文字を16pxにすると、20pxの言葉は最初から切らずに全体を小さくする", () => {
    const long = [word("すごい", 13), word("い".repeat(16), 2), word("草", 1)];
    const calls: number[] = [];

    const placed = fitWords(long, placeInLine(300, calls), {
      minFontSize: 16,
      maxFontSize: 64,
    }).map((p) => p.word);

    expect(placed.map((w) => w.label)).toEqual(["すごい", "い".repeat(16), "草"]);
    expect(placed.map((w) => w.fontSize)).toEqual(
      sizeWords(long, { minFontSize: 16, maxFontSize: 48 }).map((w) => w.fontSize),
    );
    expect(calls).toEqual([64, 60, 56, 52, 48]);
  });

  test("一番小さい文字を16pxにすると、16pxの言葉が幅に収まらないときは、全体を小さくせずにその言葉だけを切る", () => {
    const long = [word("すごい", 8), word("あ".repeat(20), 1)];
    const calls: number[] = [];

    const placed = fitWords(long, placeInLine(240, calls), {
      minFontSize: 16,
      maxFontSize: 64,
    }).map((p) => p.word);

    expect(placed.map((w) => [w.label, w.fontSize])).toEqual([
      ["すごい", 64],
      [`${"あ".repeat(14)}…`, 16],
    ]);
    expect(calls).toEqual([64]);
  });

  test("一番小さい文字を16pxにして一番大きい文字を32pxにしても幅に収まらない言葉だけを、省略記号で切る", () => {
    const long = [word("あ".repeat(12), 8), word("すごい", 1)];
    const calls: number[] = [];

    const placed = fitWords(long, placeInLine(320, calls), {
      minFontSize: 16,
      maxFontSize: 64,
    }).map((p) => p.word);

    expect(placed.map((w) => [w.label, w.fontSize])).toEqual([
      [`${"あ".repeat(9)}…`, 32],
      ["すごい", 16],
    ]);
    expect(calls).toEqual([64, 60, 56, 52, 48, 44, 40, 36, 32]);
  });

  test("件数の多い言葉を、件数の少ない言葉より小さくしない", () => {
    for (const range of [PRESENTER_RANGE, REVIEW_RANGE]) {
      for (let capacity = 100; capacity <= 5000; capacity += 50) {
        const sizes = fit(words, capacity, range).map((w) => w.fontSize);
        expect(sizes).toEqual(sizes.toSorted((a, b) => b - a));
      }
    }
  });
});
