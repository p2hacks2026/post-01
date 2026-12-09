import "@fontsource/noto-sans-jp/700.css";
import { useId } from "react";
import { type CloudWord, wordSizeRatio } from "./word-cloud";

const MIN_FONT_SIZE_PX = 20;
const MAX_FONT_SIZE_PX = 64;

// 件数順に中央、左上、右下、右上、左下へ配置する。文字が短い行には次の語も入る。
const WORD_POSITIONS = [
  "relative -top-0.5 order-3 min-w-1/2 ps-[2.4%] only:pt-12.5",
  "order-1 min-h-12.5 min-w-[59.5%] pe-2",
  "order-5 ms-auto min-w-[40.5%] pt-2.25",
  "order-2 pt-5.25",
  "order-4 ps-[9.5%] pt-5.25",
];

// words は countWords が返す件数の降順。
export function WordCloud({ words }: { words: readonly CloudWord[] }) {
  const headingId = useId();
  const maxCount = words[0]?.count ?? 0;
  const minCount = words.at(-1)?.count ?? 0;

  return (
    <section
      aria-labelledby={headingId}
      className="flex h-full min-h-0 w-full min-w-0 flex-col gap-3 rounded-xl border border-dark-border bg-dark-surface p-4 font-word-cloud font-bold text-dark-text antialiased"
    >
      <h2 id={headingId} className="text-xs leading-[1.18]">
        みんなの注目！
      </h2>
      {words.length > 0 && (
        <ul className="flex min-h-0 flex-1 flex-wrap content-start items-start overflow-y-auto leading-[1.22] wrap-anywhere">
          {words.map((word, index) => {
            const ratio = wordSizeRatio(word.count, minCount, maxCount);
            const fontSize = MIN_FONT_SIZE_PX + (MAX_FONT_SIZE_PX - MIN_FONT_SIZE_PX) * ratio;
            return (
              <li
                key={word.text}
                className={`max-w-full ${WORD_POSITIONS[index] ?? "order-6 px-2 pt-2"}`}
                style={{ color: word.color, fontSize }}
              >
                {word.text}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
