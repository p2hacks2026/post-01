import { describe, expect, test, vi } from "vitest";
import type { Word } from "@shared/exclamation";
import { extractWords, pickWords } from "./word-extraction";

const known: Word[] = [
  { id: "oji", text: "おじかわいい" },
  { id: "kansei", text: "完成度高い" },
  { id: "ai", text: "AI" },
];

describe("pickWords", () => {
  test("既出の言葉の番号を返したとき、その言葉の ID を選ぶ", () => {
    expect(pickWords("おじ可愛い", known, { words: [{ text: "おじ可愛い", same: 1 }] })).toEqual([
      { id: "oji" },
    ]);
  });

  test("新しい言葉は原文にあるまとまりのまま選び、否定を落とさない", () => {
    expect(
      pickWords("完成度は高くない", known, { words: [{ text: "完成度は高くない", same: null }] }),
    ).toEqual([{ text: "完成度は高くない" }]);
  });

  test("1つのコメントから複数の言葉を選ぶ", () => {
    expect(
      pickWords("UIきれい、でも重そう", known, {
        words: [
          { text: "UIきれい", same: null },
          { text: "重そう", same: null },
        ],
      }),
    ).toEqual([{ text: "UIきれい" }, { text: "重そう" }]);
  });

  test("1文字の言葉も選ぶ", () => {
    expect(pickWords("草", known, { words: [{ text: "草", same: null }] })).toEqual([
      { text: "草" },
    ]);
  });

  test("原文にない新しい言葉は捨てる", () => {
    expect(
      pickWords("おもろい", known, {
        words: [
          { text: "おもしろい", same: null },
          { text: "おもろい", same: null },
        ],
      }),
    ).toEqual([{ text: "おもろい" }]);
  });

  test("ない番号を返したときは、原文にある言葉なら新しい言葉にする", () => {
    expect(pickWords("すごい", known, { words: [{ text: "すごい", same: 9 }] })).toEqual([
      { text: "すごい" },
    ]);
  });

  test("全角と半角、英字の大文字と小文字だけが違う既出の言葉は、その言葉の ID を選ぶ", () => {
    expect(pickWords("ａｉ", known, { words: [{ text: "ａｉ", same: null }] })).toEqual([
      { id: "ai" },
    ]);
  });

  test("新しい言葉の全角英数字と半角カナは、幅を揃えた表記にする", () => {
    expect(pickWords("ﾅﾙﾎﾄﾞ ＵＩ", known, { words: [{ text: "ﾅﾙﾎﾄﾞ ＵＩ", same: null }] })).toEqual([
      { text: "ナルホド UI" },
    ]);
  });

  test("言葉を1つも返さなかったときは、前後の空白を除いた文章をそのまま1つの言葉にする", () => {
    expect(pickWords(" わかりやすい ", known, { words: [] })).toEqual([{ text: "わかりやすい" }]);
  });

  test("AI が失敗したときは文章をそのまま1つの言葉にし、同じ表記の既出の言葉があればその言葉にする", () => {
    expect(pickWords("すごい説明", known, null)).toEqual([{ text: "すごい説明" }]);
    expect(pickWords("完成度高い", known, null)).toEqual([{ id: "kansei" }]);
  });
});

function fakeAi(reply: () => Promise<unknown>) {
  const run = vi.fn(reply);
  return { ai: { run } as unknown as Ai, run };
}

function reply(content: string) {
  return Promise.resolve({ choices: [{ message: { content } }] });
}

describe("extractWords", () => {
  test("既出の言葉に番号を付けてコメントと一緒に渡し、返した言葉を選ぶ", async () => {
    const { ai, run } = fakeAi(() => reply('{"words":[{"text":"かわいいおじ","same":1}]}'));

    const choices = await extractWords(ai, "かわいいおじ", known);

    expect(choices).toEqual([{ id: "oji" }]);
    const [, input] = (run.mock.calls[0] ?? []) as unknown[];
    expect(input).toMatchObject({
      messages: [
        { role: "system" },
        {
          role: "user",
          content: "既出の言葉:\n1. おじかわいい\n2. 完成度高い\n3. AI\n\nコメント: かわいいおじ",
        },
      ],
      chat_template_kwargs: { enable_thinking: false },
    });
  });

  test("呼び出しが失敗したときは文章をそのまま1つの言葉にする", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { ai } = fakeAi(() => Promise.reject(new Error("capacity exceeded")));

    expect(await extractWords(ai, "デモ見たい", known)).toEqual([{ text: "デモ見たい" }]);
  });

  test("決めた形の JSON を返さなかったときは文章をそのまま1つの言葉にする", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { ai } = fakeAi(() => reply('{"words":["デモ見たい"]}'));

    expect(await extractWords(ai, "デモ見たい", known)).toEqual([{ text: "デモ見たい" }]);
  });
});
