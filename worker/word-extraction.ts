import * as z from "zod";
import type { Word } from "@shared/exclamation";
import type { WordChoice } from "./db/words";

// 決めた理由は ADR にある。思考を切ると、1件をおよそ1秒で返した
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
// 待っても返らない呼び出しがあったので、ここで打ち切って文章をそのまま言葉にする
const TIMEOUT_MS = 15_000;
// 1件のコメントの答えに要るトークンの見積もり。まとめて渡した件数に掛けて上限にする
const MAX_TOKENS_PER_COMMENT = 128;

const SYSTEM_PROMPT = `あなたは発表へのコメントから、聴取者の反応を表す言葉を取り出す。記号（A、B、C…）を付けたコメントを1つ以上渡すので、すべてのコメントについて、comment にコメントの記号を入れて返す。
- コメントから、反応を表す短い言葉を、原文にあるまとまりのまま text に取り出す。1つのコメントから複数取り出してよい
- 否定（〜ない、〜にくい）と疑問（なぜ、〜の？）の部分は落とさない。原文にない言葉は足さない
- 取り出した言葉が、既出の言葉か、前のコメントで取り出した言葉と、表記ゆれ（ひらがな、カタカナ、漢字、送り仮名、長音、小さい文字、記号）か、はっきり同じ反応を表す言い換えなら、その言葉をそのまま same_as に書き写す。どれとも違えば same_as は null にする
- 対象が違う言葉や、褒め・否定・疑問の別が違う言葉はまとめない
- コメント全体が短い反応（「草」「いいね」「すごっ」など）なら、そのまま1つの言葉にする
- 反応を表す言葉がなければ words を空にする
- JSON は改行と字下げを入れずに1行で返す`;

const outputSchema = z.object({
  comments: z.array(
    z.object({
      comment: z.string(),
      words: z.array(z.object({ text: z.string(), same_as: z.string().nullable() })),
    }),
  ),
});

type Output = z.infer<typeof outputSchema>;

// まとめて渡すコメント1件
export type Comment = { exclamationId: string; text: string };

// 全角空白・全角ASCII・半角カナと句読点の幅を揃える。濁点・半濁点はカタカナと一緒に変換する。
const WIDTH_VARIANTS = /[゙-゚ァ-ヺ　！-～｡-ﾟ]+/gu;

function unifyWidth(text: string): string {
  return text.replace(WIDTH_VARIANTS, (part) => part.normalize("NFKC"));
}

// 表記を比べるときの形。英字の大文字と小文字は区別しない
function comparable(text: string): string {
  return unifyWidth(text).toLowerCase();
}

// プロンプトでコメントに付ける記号。A から Z の次は AA、AB と続ける
function commentLabel(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  return index < 26 ? letter : `${commentLabel(Math.floor(index / 26) - 1)}${letter}`;
}

function userPrompt(comments: readonly Comment[], known: readonly Word[]): string {
  const list = known.length === 0 ? "なし" : known.map((word) => `- ${word.text}`).join("\n");
  const lines = comments.map((comment, i) => `${commentLabel(i)}. ${comment.text}`).join("\n");
  return `既出の言葉:\n${list}\n\nコメント:\n${lines}`;
}

// まとめて渡したコメントの言葉を、渡した順に選んでいく。
// 新しい言葉は、同じ呼び出しの後ろのコメントからも同じ表記で指せるように覚えておく
class WordPicker {
  private readonly added: string[] = [];

  constructor(private readonly known: readonly Word[]) {}

  // 同じ表記の言葉が既出か、同じ呼び出しの前のコメントで選ばれていれば、その言葉を指す
  private find(text: string): WordChoice | null {
    const key = comparable(text);
    const knownWord = this.known.find((word) => comparable(word.text) === key);
    if (knownWord) return { id: knownWord.id };
    const added = this.added.find((word) => comparable(word) === key);
    return added === undefined ? null : { text: added };
  }

  private byText(text: string): WordChoice {
    const found = this.find(text);
    if (found) return found;
    this.added.push(text);
    return { text };
  }

  // 原文にない新しい言葉は捨てる。1つも残らなければ、文章をそのまま1つの言葉にする
  pick(comment: string, words: Output["comments"][number]["words"]): WordChoice[] {
    const choices: WordChoice[] = [];
    for (const { text, same_as } of words) {
      const same = same_as === null ? null : this.find(unifyWidth(same_as.trim()));
      if (same) {
        choices.push(same);
        continue;
      }
      const word = unifyWidth(text.trim());
      if (word !== "" && comparable(comment).includes(comparable(word))) {
        choices.push(this.byText(word));
      }
    }
    if (choices.length > 0) return choices;
    return [this.byText(unifyWidth(comment.trim()))];
  }
}

// AI の出力から、コメントごとに「！」に付ける言葉を選ぶ。output が null のときは AI が失敗した。
// 答えのないコメントと AI が失敗したときは、文章をそのまま1つの言葉にする
export function pickWords(
  comments: readonly Comment[],
  known: readonly Word[],
  output: Output | null,
): WordChoice[][] {
  const picker = new WordPicker(known);
  return comments.map((comment, i) => {
    const answer = output?.comments.find((item) => item.comment === commentLabel(i));
    return picker.pick(comment.text, answer?.words ?? []);
  });
}

async function runModel(
  ai: Ai,
  comments: readonly Comment[],
  known: readonly Word[],
): Promise<Output> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const aborted = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });
  const result = await Promise.race([
    ai.run(
      MODEL,
      {
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt(comments, known) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "words", schema: z.toJSONSchema(outputSchema), strict: true },
        },
        max_tokens: MAX_TOKENS_PER_COMMENT * comments.length,
        temperature: 0,
        chat_template_kwargs: { enable_thinking: false },
      },
      { signal },
    ),
    aborted,
  ]);
  const content = result.choices[0]?.message.content;
  if (typeof content !== "string") throw new Error("Workers AI returned no content");
  return outputSchema.parse(JSON.parse(content));
}

// 複数のコメントの文章から言葉を1回の呼び出しで取り出し、既出の言葉に当てはめる。
// 戻り値は comments と同じ順に並ぶ。AI が失敗しても例外は投げない
export async function extractWords(
  ai: Ai,
  comments: readonly Comment[],
  known: readonly Word[],
): Promise<WordChoice[][]> {
  const output = await runModel(ai, comments, known).catch((error: unknown) => {
    console.error("Failed to extract words", error);
    return null;
  });
  return pickWords(comments, known, output);
}
