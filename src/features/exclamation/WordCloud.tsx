import "@fontsource/noto-sans-jp/700.css";
import { IconLoader2 } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";
import { type CloudLayoutStyle, loadCloudFont, type PlacedWord, placeWords } from "./cloud-layout";
import { createThrottle, type Throttle } from "./throttle";
import type { CloudWord } from "./word-cloud";

// 点滅を避けるため、表示を変えるのは1秒に1回までにする
const UPDATE_INTERVAL_MS = 1000;

// 位置、大きさ、色のどれかが変わった言葉は別の要素として出し直し、不透明度だけで入れ替える
function placedKey({ word, label, x, y, fontSize }: PlacedWord): string {
  return `${word.text}\u0000${label}\u0000${x},${y},${fontSize},${word.color}`;
}

type Layout = { placed: PlacedWord[]; leaving: PlacedWord[] };

type LayoutInput = {
  words: readonly CloudWord[];
  area: [number, number];
  variant: WordCloudVariant;
};

export const WORD_CLOUD_VARIANTS = ["presenterTool", "review"] as const;
export type WordCloudVariant = (typeof WORD_CLOUD_VARIANTS)[number];

export const VARIANT_STYLES = {
  presenterTool: {
    cardClassName: "gap-3 p-4",
    headingClassName: "text-xs leading-[1.18]",
    minFontSize: 20,
    maxFontSize: 64,
    wordPadding: 6,
  },
  review: {
    cardClassName: "gap-4 p-6",
    headingClassName: "text-xl leading-[1.18]",
    minFontSize: 20,
    maxFontSize: 112,
    wordPadding: 10,
  },
} as const satisfies Record<
  WordCloudVariant,
  CloudLayoutStyle & { cardClassName: string; headingClassName: string }
>;

function WordCloudSkeleton() {
  return (
    <output
      aria-label="みんなの注目を読み込み中"
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="flex w-full max-w-88 animate-pulse flex-col items-center gap-3 motion-reduce:animate-none"
      >
        <div className="flex w-full items-center justify-between gap-4 px-2">
          <div className="h-5 w-2/5 rounded-md bg-dark-text/10" />
          <div className="h-4 w-1/3 rounded-md bg-dark-text/10" />
        </div>
        <div className="h-8 w-3/4 rounded-md bg-dark-text/10" />
        <div className="flex w-full items-center justify-between gap-4 px-4">
          <div className="h-4 w-1/4 rounded-md bg-dark-text/10" />
          <div className="h-5 w-2/5 rounded-md bg-dark-text/10" />
        </div>
      </div>
    </output>
  );
}

// words は countWords が返す並び。届くたびに渡してよく、配置と表示は1秒に1回までにまとめる。
// 言葉の位置は d3-cloud で決め、出ている言葉はできるだけ同じ位置に残す。
export function WordCloud({
  words,
  variant,
  emptyText,
  loading = false,
  extracting = false,
}: {
  words: readonly CloudWord[];
  variant: WordCloudVariant;
  emptyText?: string;
  loading?: boolean;
  extracting?: boolean;
}) {
  const { cardClassName, headingClassName } = VARIANT_STYLES[variant];
  const headingId = useId();
  const areaRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState<[number, number] | null>(null);
  const [layout, setLayout] = useState<Layout>({ placed: [], leaving: [] });
  // 画面に出している配置。次の配置は、この位置を前回の位置として決める
  const shown = useRef<PlacedWord[]>([]);
  const throttle = useRef<Throttle<LayoutInput> | null>(null);

  // 配置は重いので、届くたびではなく画面に出すときにだけ決める
  useEffect(() => {
    const created = createThrottle<LayoutInput>(UPDATE_INTERVAL_MS, (input) => {
      const previous = new Map(shown.current.map((p) => [p.word.text, p]));
      const placed = placeWords(input.words, input.area, VARIANT_STYLES[input.variant], previous);
      const keys = new Set(placed.map(placedKey));
      const leaving = shown.current.filter((p) => !keys.has(placedKey(p)));
      shown.current = placed;
      setLayout({ placed, leaving });
    });
    throttle.current = created;
    return () => created.cancel();
  }, []);

  useEffect(() => {
    const element = areaRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const width = Math.floor(entry.contentRect.width);
      const height = Math.floor(entry.contentRect.height);
      setArea((current) =>
        current?.[0] === width && current[1] === height ? current : [width, height],
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // 書体の読み込みを待つ時間が更新ごとに違っても、出す間隔は1秒より短くならない
  useEffect(() => {
    if (!area) return;
    let cancelled = false;
    const run = () => {
      if (!cancelled) throttle.current?.push({ words, area, variant });
    };
    // 書体を読み込んでから形を測る。読み込めなくても代わりの書体で並べる
    void loadCloudFont(words).then(run, run);
    return () => {
      cancelled = true;
    };
  }, [words, area, variant]);

  const showSkeleton = loading && words.length === 0;

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={loading || undefined}
      className={`relative flex h-full min-h-0 w-full min-w-0 flex-col rounded-xl border border-dark-border bg-dark-surface font-noto font-bold text-dark-text antialiased ${cardClassName}`}
    >
      <h2 id={headingId} className={headingClassName}>
        みんなの注目！
      </h2>
      {!loading && !extracting && emptyText !== undefined && words.length === 0 && (
        <p className="font-sans text-sm font-normal text-dark-text/60">{emptyText}</p>
      )}
      <div ref={areaRef} className="relative min-h-0 flex-1">
        {showSkeleton && <WordCloudSkeleton />}
        {area && (
          <svg
            className="absolute inset-0 size-full"
            viewBox={`${-area[0] / 2} ${-area[1] / 2} ${area[0]} ${area[1]}`}
          >
            {layout.leaving.map((p) => (
              <text
                key={`leaving\u0000${placedKey(p)}`}
                aria-hidden
                x={p.x}
                y={p.y}
                textAnchor="middle"
                fontSize={p.fontSize}
                fill={p.word.color}
                className="opacity-0 transition-opacity duration-300 ease-out starting:opacity-100"
              >
                {p.label}
              </text>
            ))}
            {layout.placed.map((p) => (
              <text
                key={placedKey(p)}
                x={p.x}
                y={p.y}
                textAnchor="middle"
                fontSize={p.fontSize}
                fill={p.word.color}
                className="transition-opacity duration-300 ease-out starting:opacity-0"
              >
                {p.label}
              </text>
            ))}
          </svg>
        )}
      </div>
      {extracting && !showSkeleton && (
        <output className="pointer-events-none absolute bottom-2 left-4 -mx-1.5 flex items-center gap-1.5 rounded bg-dark-surface/85 px-1.5 py-0.5 font-sans text-xs leading-[1.2] font-normal text-dark-text/60 transition-opacity duration-200 starting:opacity-0">
          <IconLoader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin" />
          ことばを抽出中…
        </output>
      )}
    </section>
  );
}
