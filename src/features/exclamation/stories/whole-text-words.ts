import type { Exclamation, ExclamationWords } from "@shared/exclamation";

// stories ではサーバーが言葉を取り出さないので、AI が使えなかったときと同じく文章をそのまま1つの言葉にする
export function wholeTextWords(exclamations: readonly Exclamation[]): ExclamationWords[] {
  return exclamations.flatMap(({ id, text }) =>
    text === null ? [] : [{ exclamationId: id, words: [{ id: text, text }] }],
  );
}
