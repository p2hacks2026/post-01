import { EXCLAMATION_KINDS } from "@shared/exclamation-kinds";
import { useEffect, useRef } from "react";
import { SlideNumber } from "../../components/SlideNumber";
import type { ReviewSlide } from "./ReviewScreen";

export function ReviewSlideList({
  slides,
  currentIndex,
  onSelect,
}: {
  slides: readonly ReviewSlide[];
  // 右で画面の上に止まっているスライド。まだどのまとまりも上に来ていなければ null
  currentIndex: number | null;
  onSelect: (index: number) => void;
}) {
  const listRef = useRef<HTMLOListElement>(null);

  // 印の付いた1枚が一覧の外に出たときだけ、見える位置まで一覧を動かす
  useEffect(() => {
    if (currentIndex === null) return;
    listRef.current?.children[currentIndex]?.scrollIntoView({ block: "nearest" });
  }, [currentIndex]);

  return (
    <ol ref={listRef} className="@container flex flex-col gap-4 py-7 pr-6 pl-4">
      {slides.map((slide, index) => {
        const count = slide.exclamations.length;
        const kinds = EXCLAMATION_KINDS.filter((kind) =>
          slide.exclamations.some((exclamation) => exclamation.kind === kind.id),
        );
        const current = index === currentIndex;
        return (
          <li key={slide.thumbnailUrl} className="flex items-start gap-2">
            <SlideNumber number={index + 1} selected={current} />
            <div className="relative min-w-0 flex-1">
              <button
                type="button"
                aria-label={`スライド ${index + 1}、「！」${count} 件`}
                aria-current={current}
                className="block w-full overflow-hidden rounded-[5px]"
                onClick={() => onSelect(index)}
              >
                <img
                  src={slide.thumbnailUrl}
                  alt=""
                  loading="lazy"
                  className="aspect-video w-full bg-neutral-200 object-contain"
                />
              </button>
              {/* 枠は画像の内側に重ね、画像の寸法とバッジの位置を変えない */}
              {current && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-[5px] ring-2 ring-primary ring-inset"
                />
              )}
              {count > 0 && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute -top-2 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-[5px] text-xs/5 font-bold text-white ring-2 ring-dark-bg"
                >
                  {count}
                </span>
              )}
            </div>
            {/* 四角を高さのない枠に入れて行の高さをサムネイルだけで決め、6色そろった行だけ伸びるのを防ぐ */}
            <div aria-hidden className="relative w-3 shrink-0 self-stretch @max-[216px]:w-7">
              <div className="absolute top-1/2 left-0 flex -translate-y-1/2 flex-col content-start gap-1 @max-[216px]:max-h-11 @max-[216px]:flex-wrap">
                {kinds.map((kind) => (
                  <span
                    key={kind.id}
                    className="size-3 rounded-[3px]"
                    style={{ backgroundColor: kind.color }}
                  />
                ))}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
