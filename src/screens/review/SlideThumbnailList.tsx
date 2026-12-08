export function SlideThumbnailList({
  slides,
  onSelect,
}: {
  slides: { thumbnailUrl: string; exclamationCount: number }[];
  onSelect: (index: number) => void;
}) {
  return (
    <ol className="flex flex-col gap-4 px-12 py-6">
      {slides.map((slide, index) => (
        <li key={slide.thumbnailUrl} className="relative">
          <span
            aria-hidden
            className="absolute top-0 right-full pr-2 text-sm text-light-text-muted"
          >
            {index + 1}
          </span>
          <button
            type="button"
            aria-label={`スライド ${index + 1}、「！」${slide.exclamationCount} 件`}
            className="relative block w-full cursor-pointer"
            onClick={() => onSelect(index)}
          >
            <img
              src={slide.thumbnailUrl}
              alt=""
              loading="lazy"
              className="aspect-video w-full bg-neutral-200 object-contain"
            />
            <span className="absolute right-1 bottom-1 min-w-6 rounded-full bg-primary px-2 text-center text-sm text-white">
              {slide.exclamationCount}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
