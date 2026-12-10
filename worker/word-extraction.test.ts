import { describe, expect, test, vi } from "vitest";
import type { Word } from "@shared/exclamation";
import { type Comment, extractWords, pickWords } from "./word-extraction";

const known: Word[] = [
  { id: "oji", text: "おじかわいい" },
  { id: "kansei", text: "完成度高い" },
  { id: "ai", text: "AI" },
];

function comments(...texts: string[]): Comment[] {
  return texts.map((text, i) => ({ exclamationId: `e${i}`, text }));
}

type Answer = { text: string; number: number };

// コメントの記号 A、B、C… の順に答えを並べる
function output(...answers: Answer[][]) {
  return {
    comments: answers.map((words, i) => ({ comment: String.fromCharCode(65 + i), words })),
  };
}

describe("pickWords", () => {
  test("既出の言葉の番号を返したとき、その言葉の ID を選ぶ", () => {
    expect(
      pickWords(comments("おじ可愛い"), known, output([{ text: "おじ可愛い", number: 1 }])),
    ).toEqual([[{ id: "oji" }]]);
  });

  test("同じ呼び出しの前のコメントの新しい言葉と同じ番号を返したとき、前のコメントの言葉にまとめる", () => {
    expect(
      pickWords(
        comments("おもろすぎ", "オモロスギ"),
        known,
        output([{ text: "おもろすぎ", number: 4 }], [{ text: "オモロスギ", number: 4 }]),
      ),
    ).toEqual([[{ text: "おもろすぎ" }], [{ text: "おもろすぎ" }]]);
  });

  test("既出の言葉にも前のコメントにもない番号を返したときは、原文にある言葉なら新しい言葉にする", () => {
    expect(pickWords(comments("すごい"), known, output([{ text: "すごい", number: 0 }]))).toEqual([
      [{ text: "すごい" }],
    ]);
  });

  test("新しい言葉は原文にあるまとまりのまま選び、否定を落とさない", () => {
    expect(
      pickWords(
        comments("完成度は高くない"),
        known,
        output([{ text: "完成度は高くない", number: 4 }]),
      ),
    ).toEqual([[{ text: "完成度は高くない" }]]);
  });

  test("1つのコメントから複数の言葉を選ぶ", () => {
    expect(
      pickWords(
        comments("UIきれい、でも重そう"),
        known,
        output([
          { text: "UIきれい", number: 4 },
          { text: "重そう", number: 5 },
        ]),
      ),
    ).toEqual([[{ text: "UIきれい" }, { text: "重そう" }]]);
  });

  test("1文字の言葉も選ぶ", () => {
    expect(pickWords(comments("草"), known, output([{ text: "草", number: 4 }]))).toEqual([
      [{ text: "草" }],
    ]);
  });

  test("原文にない新しい言葉は捨てる", () => {
    expect(
      pickWords(
        comments("おもろい"),
        known,
        output([
          { text: "おもしろい", number: 4 },
          { text: "おもろい", number: 5 },
        ]),
      ),
    ).toEqual([[{ text: "おもろい" }]]);
  });

  test("全角と半角、英字の大文字と小文字だけが違う既出の言葉は、その言葉の ID を選ぶ", () => {
    expect(pickWords(comments("ａｉ"), known, output([{ text: "ａｉ", number: 4 }]))).toEqual([
      [{ id: "ai" }],
    ]);
  });

  test("新しい言葉の全角英数字と半角カナは、幅を揃えた表記にする", () => {
    expect(
      pickWords(comments("ﾅﾙﾎﾄﾞ ＵＩ"), known, output([{ text: "ﾅﾙﾎﾄﾞ ＵＩ", number: 4 }])),
    ).toEqual([[{ text: "ナルホド UI" }]]);
  });

  test("言葉を1つも返さなかったコメントと答えのないコメントは、前後の空白を除いた文章をそのまま1つの言葉にする", () => {
    expect(pickWords(comments(" わかりやすい ", "デモ見たい"), known, output([]))).toEqual([
      [{ text: "わかりやすい" }],
      [{ text: "デモ見たい" }],
    ]);
  });

  test("AI が失敗したときはコメントごとに文章をそのまま1つの言葉にし、同じ表記の言葉があればその言葉にする", () => {
    expect(pickWords(comments("すごい説明", "完成度高い", "すごい説明"), known, null)).toEqual([
      [{ text: "すごい説明" }],
      [{ id: "kansei" }],
      [{ text: "すごい説明" }],
    ]);
  });
});

function fakeAi(reply: () => Promise<unknown>) {
  const run = vi.fn(reply);
  return { ai: { run } as unknown as Ai, run };
}

function reply(content: unknown) {
  return Promise.resolve({ choices: [{ message: { content: JSON.stringify(content) } }] });
}

describe("extractWords", () => {
  test("既出の言葉の一覧と、記号を付けたコメントを1回で渡し、コメントの順に言葉を返す", async () => {
    const { ai, run } = fakeAi(() =>
      reply(output([{ text: "かわいいおじ", number: 1 }], [{ text: "完成度たかい", number: 2 }])),
    );

    const choices = await extractWords(ai, comments("かわいいおじ", "完成度たかい"), known);

    expect(choices).toEqual([[{ id: "oji" }], [{ id: "kansei" }]]);
    expect(run).toHaveBeenCalledTimes(1);
    const [, input] = (run.mock.calls[0] ?? []) as unknown[];
    expect(input).toMatchObject({
      messages: [
        { role: "system", content: expect.stringContaining("4 から順に新しい番号を付ける") },
        {
          role: "user",
          content:
            "既出の言葉:\n1. おじかわいい\n2. 完成度高い\n3. AI\n\nコメント:\nA. かわいいおじ\nB. 完成度たかい",
        },
      ],
      max_tokens: 256,
      chat_template_kwargs: { enable_thinking: false },
    });
  });

  test("呼び出しが失敗したときは、まとめたコメントをそれぞれ文章のまま1つの言葉にする", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { ai } = fakeAi(() => Promise.reject(new Error("capacity exceeded")));

    expect(await extractWords(ai, comments("デモ見たい", "草"), known)).toEqual([
      [{ text: "デモ見たい" }],
      [{ text: "草" }],
    ]);
  });

  test("決めた形の JSON を返さなかったときは、文章をそのまま1つの言葉にする", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { ai } = fakeAi(() => reply({ words: ["デモ見たい"] }));

    expect(await extractWords(ai, comments("デモ見たい"), known)).toEqual([
      [{ text: "デモ見たい" }],
    ]);
  });
});
