import { SlideNumber } from "../../components/SlideNumber";
import type { ReviewSlide } from "./ReviewScreen";
import { KINDS_IN_DISPLAY_ORDER } from "./kinds";

export function ReviewSlideList({
  slides,
  onSelect,
}: {
  slides: readonly ReviewSlide[];
  onSelect: (index: number) => void;
}) {
  return (
    <ol className="@container flex flex-col gap-4 py-7 pr-6 pl-4">
      {slides.map((slide, index) => {
        const count = slide.exclamations.length;
        const kinds = KINDS_IN_DISPLAY_ORDER.filter((kind) =>
          slide.exclamations.some((exclamation) => exclamation.kind === kind.id),
        );
        return (
          <li key={slide.thumbnailUrl} className="flex items-start gap-2">
            <SlideNumber number={index + 1} selected={false} />
            <div className="relative min-w-0 flex-1">
              <button
                type="button"
                aria-label={`スライド ${index + 1}、「！」${count} 件`}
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
