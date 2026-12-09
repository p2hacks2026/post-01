export function SlideList({
  thumbnailUrls,
  selectedIndex,
  onSelect,
}: {
  thumbnailUrls: readonly string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <ol className="flex flex-col gap-4 px-12 py-4">
      {thumbnailUrls.map((thumbnailUrl, index) => (
        <li key={thumbnailUrl} className="relative">
          <span className="absolute top-0 right-full mr-2 text-xs text-light-text-muted">
            {index + 1}
          </span>
          <button
            type="button"
            aria-label={`スライド ${index + 1}`}
            aria-current={index === selectedIndex}
            className={`block w-full overflow-hidden rounded-[5px] border-2 ${index === selectedIndex ? "border-primary" : "border-transparent"}`}
            onClick={() => onSelect(index)}
          >
            <img
              src={thumbnailUrl}
              alt=""
              loading="lazy"
              className="aspect-video w-full bg-neutral-200 object-contain"
            />
          </button>
        </li>
      ))}
    </ol>
  );
}
