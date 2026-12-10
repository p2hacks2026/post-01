import type { Exclamation, ExclamationWords } from "@shared/exclamation";

// stories ではサーバーが言葉を取り出さないので、AI が使えなかったときと同じく、文章をそのまま1つの言葉にする。
// 同じ文章は同じ言葉として数える
export function wholeTextWords(exclamations: readonly Exclamation[]): ExclamationWords[] {
  return exclamations.flatMap(({ id, text }) =>
    text === null ? [] : [{ exclamationId: id, words: [{ id: text, text }] }],
  );
}
