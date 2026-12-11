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
    <ol className="flex flex-col gap-4 py-6 pr-12 pl-4">
      {thumbnailUrls.map((thumbnailUrl, index) => {
        const selected = index === selectedIndex;
        return (
          // 画像の URL が替わっても img を作り直さず、灰色の枠を挟まない
          // oxlint-disable-next-line react/no-array-index-key
          <li key={index} className="flex items-start gap-2">
            <span
              className={`w-6 shrink-0 text-right text-xs font-bold ${selected ? "text-dark-text" : "text-dark-text-muted"}`}
            >
              {index + 1}
            </span>
            <button
              type="button"
              aria-label={`スライド ${index + 1}`}
              aria-current={selected}
              className={`block min-w-0 flex-1 cursor-pointer overflow-hidden rounded-[4px] border-2 ${selected ? "border-primary" : "border-transparent"}`}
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
        );
      })}
    </ol>
  );
}
