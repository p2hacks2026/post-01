import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";

type SlideSwitcherProps = {
  slideNumber: number;
  // 切り替えられる中で最も後ろのスライドの番号
  lastSlideNumber: number;
  onPrevious: () => void;
  onNext: () => void;
};

export function SlideSwitcher({
  slideNumber,
  lastSlideNumber,
  onPrevious,
  onNext,
}: SlideSwitcherProps) {
  return (
    <nav
      aria-label="スライドの切り替え"
      className="flex h-8 shrink-0 items-center gap-2 rounded-[9px] border border-dark-border bg-dark-surface px-2 text-dark-text"
    >
      <button
        type="button"
        aria-label="前のスライド"
        disabled={slideNumber <= 1}
        onClick={onPrevious}
        className="cursor-pointer disabled:cursor-default disabled:opacity-40"
      >
        <IconChevronLeft aria-hidden="true" className="size-6" />
      </button>
      <span className="text-center tabular-nums">
        <span className="tracking-[0.27em]">{slideNumber}/</span>
        <span className="tracking-[0.04em]">{lastSlideNumber}</span>
      </span>
      <button
        type="button"
        aria-label="次のスライド"
        disabled={slideNumber >= lastSlideNumber}
        onClick={onNext}
        className="cursor-pointer disabled:cursor-default disabled:opacity-40"
      >
        <IconChevronRight aria-hidden="true" className="size-6" />
      </button>
    </nav>
  );
}
