import "@fontsource/noto-sans-jp/latin-400.css";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";

type SlideSwitcherProps = {
  slideNumber: number;
  // 切り替えられる中で最も後ろのスライドの番号
  lastSlideNumber: number;
  onPrevious: () => void;
  onNext: () => void;
};

const buttonClass =
  "flex size-11 cursor-pointer items-center justify-center rounded-lg enabled:hover:bg-dark-border/60 focus-visible:outline-2 focus-visible:outline-secondary disabled:cursor-default disabled:opacity-40";

export function SlideSwitcher({
  slideNumber,
  lastSlideNumber,
  onPrevious,
  onNext,
}: SlideSwitcherProps) {
  const digits = String(lastSlideNumber).length;

  return (
    <nav
      aria-label="スライドの切り替え"
      className="inline-flex shrink-0 items-center rounded-[9px] border border-dark-border bg-dark-surface text-dark-text"
    >
      <button
        type="button"
        aria-label="前のスライド"
        disabled={slideNumber <= 1}
        onClick={onPrevious}
        className={buttonClass}
      >
        <IconChevronLeft aria-hidden="true" className="size-6" />
      </button>
      {/* 桁数が増えても前後のボタンの位置が動かない幅を確保する */}
      <span
        className="inline-flex items-baseline justify-center gap-1 px-1 font-noto tabular-nums"
        style={{ minWidth: `calc(${digits * 2}ch + 1.5rem)` }}
      >
        <span>{slideNumber}</span>
        <span>/</span>
        <span>{lastSlideNumber}</span>
      </span>
      <button
        type="button"
        aria-label="次のスライド"
        disabled={slideNumber >= lastSlideNumber}
        onClick={onNext}
        className={buttonClass}
      >
        <IconChevronRight aria-hidden="true" className="size-6" />
      </button>
    </nav>
  );
}
