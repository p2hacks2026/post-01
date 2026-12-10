import * as z from "zod";
import type { Word } from "@shared/exclamation";
import type { WordChoice } from "./db/words";

// 決めた理由は ADR にある。思考を切ると、1件をおよそ1秒で返した
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
// 待っても返らない呼び出しがあったので、ここで打ち切って文章をそのまま言葉にする
const TIMEOUT_MS = 10_000;
const MAX_TOKENS = 256;

const SYSTEM_PROMPT = `あなたは発表へのコメントから、聴取者の反応を表す言葉を取り出す。
- コメントから、反応を表す短い言葉を、原文にあるまとまりのまま取り出す。1つのコメントから複数取り出してよい
- 否定（〜ない、〜にくい）と疑問（なぜ、〜の？）の部分は落とさない。原文にない言葉は足さない
- 表記ゆれ（ひらがな、カタカナ、漢字、送り仮名、長音、小さい文字、記号）と、はっきり同じ反応を表す言い換えは、既出の言葉の番号を same に入れる
- 対象が違う言葉や、褒め・否定・疑問の別が違う言葉は、既出の言葉にまとめない。same は null にする
- コメント全体が短い反応（「草」「いいね」「すごっ」など）なら、そのまま1つの言葉にする
- 反応を表す言葉がなければ words を空にする`;

const outputSchema = z.object({
  words: z.array(z.object({ text: z.string(), same: z.int().nullable() })),
});

type Output = z.infer<typeof outputSchema>;

// 全角空白・全角ASCII・半角カナと句読点の幅を揃える。濁点・半濁点はカタカナと一緒に変換する。
const WIDTH_VARIANTS = /[゙-゚ァ-ヺ　！-～｡-ﾟ]+/gu;

function unifyWidth(text: string): string {
  return text.replace(WIDTH_VARIANTS, (part) => part.normalize("NFKC"));
}

// 表記を比べるときの形。英字の大文字と小文字は区別しない
function comparable(text: string): string {
  return unifyWidth(text).toLowerCase();
}

function userPrompt(comment: string, known: readonly Word[]): string {
  const list =
    known.length === 0 ? "なし" : known.map((word, i) => `${i + 1}. ${word.text}`).join("\n");
  return `既出の言葉:\n${list}\n\nコメント: ${comment}`;
}

// 同じ表記の言葉が既出なら、その言葉を指す
function byText(text: string, known: readonly Word[]): WordChoice {
  const found = known.find((word) => comparable(word.text) === comparable(text));
  return found ? { id: found.id } : { text };
}

// AI の出力から「！」に付ける言葉を選ぶ。output が null のときは AI が失敗した。
// 原文にない新しい言葉は捨てる。1つも残らなければ、文章をそのまま1つの言葉にする
export function pickWords(
  comment: string,
  known: readonly Word[],
  output: Output | null,
): WordChoice[] {
  const choices: WordChoice[] = [];
  for (const { text, same } of output?.words ?? []) {
    const existing = same === null ? undefined : known[same - 1];
    if (existing) {
      choices.push({ id: existing.id });
      continue;
    }
    const word = unifyWidth(text.trim());
    if (word !== "" && comparable(comment).includes(comparable(word))) {
      choices.push(byText(word, known));
    }
  }
  if (choices.length > 0) return choices;
  return [byText(unifyWidth(comment.trim()), known)];
}

async function runModel(ai: Ai, comment: string, known: readonly Word[]): Promise<Output> {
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
          { role: "user", content: userPrompt(comment, known) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "words", schema: z.toJSONSchema(outputSchema), strict: true },
        },
        max_tokens: MAX_TOKENS,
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

// コメントの文章から言葉を取り出し、既出の言葉に当てはめる。AI が失敗しても例外は投げない
export async function extractWords(
  ai: Ai,
  comment: string,
  known: readonly Word[],
): Promise<WordChoice[]> {
  const output = await runModel(ai, comment, known).catch((error: unknown) => {
    console.error("Failed to extract words", error);
    return null;
  });
  return pickWords(comment, known, output);
}
