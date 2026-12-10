import * as z from "zod";
import type { Word } from "@shared/exclamation";
import type { WordChoice } from "./db/words";

// 決めた理由は ADR にある。思考を切ると、1件をおよそ1秒で返した
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
// 待っても返らない呼び出しがあったので、ここで打ち切って文章をそのまま言葉にする
const TIMEOUT_MS = 15_000;
// 1件のコメントの答えに要るトークンの見積もり。まとめて渡した件数に掛けて上限にする
const MAX_TOKENS_PER_COMMENT = 128;

// known は既出の言葉の数。新しい言葉には、その続きの番号を付けさせる
function systemPrompt(known: number): string {
  return `あなたは発表へのコメントから、聴取者の反応を表す言葉を取り出す。記号（A、B、C…）を付けたコメントを1つ以上渡すので、すべてのコメントについて、comment にコメントの記号を入れて返す。
- コメントから、反応を表す短い言葉を、原文にあるまとまりのまま text に取り出す。1つのコメントに別々の反応が並んでいるときだけ、複数取り出す
- 否定（〜ない、〜にくい）と疑問（なぜ、〜の？）の部分は落とさない。原文にない言葉は足さない
- 言葉ごとに number に番号を入れる。表記ゆれ（ひらがな、カタカナ、漢字、送り仮名、長音、小さい文字、記号）と、はっきり同じ反応を表す言い換えは、既出の言葉の番号を入れる
- 既出の言葉のどれとも違う言葉には、${known + 1} から順に新しい番号を付ける。前のコメントの新しい言葉と、表記ゆれか、はっきり同じ反応を表す言い換えなら、その言葉と同じ番号にする
- 対象が違う言葉や、褒め・否定・疑問の別が違う言葉は、同じ番号にしない
- コメント全体が短い反応（「草」「いいね」「すごっ」など）なら、そのまま1つの言葉にする
- 反応を表す言葉がなければ words を空にする
- JSON は改行と字下げを入れずに1行で返す`;
}

const outputSchema = z.object({
  comments: z.array(
    z.object({
      comment: z.string(),
      words: z.array(z.object({ text: z.string(), number: z.int() })),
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
  const list =
    known.length === 0 ? "なし" : known.map((word, i) => `${i + 1}. ${word.text}`).join("\n");
  const lines = comments.map((comment, i) => `${commentLabel(i)}. ${comment.text}`).join("\n");
  return `既出の言葉:\n${list}\n\nコメント:\n${lines}`;
}

// まとめて渡したコメントの言葉を、渡した順に選んでいく。
// 新しい番号の言葉は、同じ呼び出しの後ろのコメントが同じ番号で指せるように覚えておく
class WordPicker {
  private readonly added: string[] = [];
  private readonly numbered = new Map<number, WordChoice>();

  constructor(private readonly known: readonly Word[]) {}

  // 同じ表記の言葉が既出か、同じ呼び出しの前のコメントで選ばれていれば、その言葉を指す
  private byText(text: string): WordChoice {
    const key = comparable(text);
    const knownWord = this.known.find((word) => comparable(word.text) === key);
    if (knownWord) return { id: knownWord.id };
    const added = this.added.find((word) => comparable(word) === key);
    if (added !== undefined) return { text: added };
    this.added.push(text);
    return { text };
  }

  // 既出の言葉の番号ならその言葉を、同じ呼び出しで先に出た新しい番号ならその言葉を選ぶ。
  // 原文にない新しい言葉は捨てる。1つも残らなければ、文章をそのまま1つの言葉にする
  pick(comment: string, words: Output["comments"][number]["words"]): WordChoice[] {
    const choices: WordChoice[] = [];
    for (const { text, number } of words) {
      const knownWord = this.known[number - 1];
      const same = number >= 1 && knownWord ? { id: knownWord.id } : this.numbered.get(number);
      if (same) {
        choices.push(same);
        continue;
      }
      const word = unifyWidth(text.trim());
      if (word !== "" && comparable(comment).includes(comparable(word))) {
        const choice = this.byText(word);
        if (number > this.known.length) this.numbered.set(number, choice);
        choices.push(choice);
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
          { role: "system", content: systemPrompt(known.length) },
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
