import "@fontsource/noto-sans-jp/700.css";
import { useEffect, useId, useRef, useState } from "react";
import { createThrottle, type Throttle } from "./throttle";
import { type CloudSlots, type CloudWord, placeWords, wordSizeRatio } from "./word-cloud";

const MIN_FONT_SIZE_PX = 20;
const MAX_FONT_SIZE_PX = 64;
// 点滅を避けるため、表示を変えるのは1秒に1回までにする
const UPDATE_INTERVAL_MS = 1000;

// 最初に出た5語を件数順に中央、左上、右下、右上、左下へ配置する。文字が短い行には次の語も入る。
const WORD_POSITIONS = [
  "relative -top-0.5 order-3 min-w-1/2 ps-[2.4%] only:pt-12.5",
  "order-1 min-h-12.5 min-w-[59.5%] pe-2",
  "order-5 ms-auto min-w-[40.5%] pt-2.25",
  "order-2 pt-5.25",
  "order-4 ps-[9.5%] pt-5.25",
];

// words は countWords が返す件数の降順。届くたびに渡してよく、表示は1秒に1回までにまとめる。
// 出ている言葉は場所を保ち、新しい言葉は空いた場所に足す。
export function WordCloud({ words }: { words: readonly CloudWord[] }) {
  const headingId = useId();
  const [slots, setSlots] = useState<CloudSlots>(() => placeWords([], words));
  const throttle = useRef<Throttle<readonly CloudWord[]> | null>(null);

  useEffect(() => {
    const created = createThrottle<readonly CloudWord[]>(UPDATE_INTERVAL_MS, (next) =>
      setSlots((previous) => placeWords(previous, next)),
    );
    throttle.current = created;
    return () => created.cancel();
  }, []);

  useEffect(() => {
    throttle.current?.push(words);
  }, [words]);

  const counts = slots.flatMap((slot) => (slot ? [slot.count] : []));
  const maxCount = Math.max(...counts);
  const minCount = Math.min(...counts);

  return (
    <section
      aria-labelledby={headingId}
      className="flex h-full min-h-0 w-full min-w-0 flex-col gap-3 rounded-xl border border-dark-border bg-dark-surface p-4 font-word-cloud font-bold text-dark-text antialiased"
    >
      <h2 id={headingId} className="text-xs leading-[1.18]">
        みんなの注目！
      </h2>
      {counts.length > 0 && (
        <ul className="flex min-h-0 flex-1 flex-wrap content-start items-start overflow-y-auto leading-[1.22] wrap-anywhere">
          {slots.map((word, index) => {
            if (!word) return null;
            const ratio = wordSizeRatio(word.count, minCount, maxCount);
            const fontSize = MIN_FONT_SIZE_PX + (MAX_FONT_SIZE_PX - MIN_FONT_SIZE_PX) * ratio;
            return (
              <li
                key={word.text}
                className={`line-clamp-2 max-w-full transition-[font-size,opacity] duration-300 ease-out starting:opacity-0 ${WORD_POSITIONS[index] ?? "order-6 px-2 pt-2"}`}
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
