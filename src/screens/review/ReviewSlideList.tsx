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
    <ol className="flex flex-col gap-4 py-7 pr-8 pl-7.5">
      {slides.map((slide, index) => {
        const kinds = KINDS_IN_DISPLAY_ORDER.filter((kind) =>
          slide.exclamations.some((exclamation) => exclamation.kind === kind.id),
        );
        return (
          <li key={slide.thumbnailUrl} className="flex items-start gap-1.5">
            <button
              type="button"
              aria-label={`スライド ${index + 1}、「！」${slide.exclamations.length} 件`}
              className="block min-w-0 flex-1 overflow-hidden rounded-[5px]"
              onClick={() => onSelect(index)}
            >
              <img
                src={slide.thumbnailUrl}
                alt=""
                loading="lazy"
                className="aspect-video w-full bg-neutral-200 object-contain"
              />
            </button>
            <div aria-hidden className="flex w-3 shrink-0 flex-col items-center gap-1 pt-0.5">
              {/* TODO: スライドごとの数字は md にない。決まるまでは、そのスライドの「！」の件数を出す */}
              <span className="text-sm font-bold text-white">{slide.exclamations.length}</span>
              {kinds.map((kind) => (
                <span
                  key={kind.id}
                  className="size-3 rounded-[3px]"
                  style={{ backgroundColor: kind.color }}
                />
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
