import { IconArrowBarUp } from "@tabler/icons-react";
import { useRef } from "react";
import { SidebarLayout } from "../../components/SidebarLayout";
import { SlideThumbnailList } from "./SlideThumbnailList";

export type ReviewSlide = { thumbnailUrl: string; exclamationCount: number };

export function ReviewScreen({
  slides,
  onExportHtml,
  exportHtmlDisabled,
}: {
  slides: ReviewSlide[];
  onExportHtml: () => void;
  exportHtmlDisabled: boolean;
}) {
  const slideRefs = useRef<(HTMLElement | null)[]>([]);

  return (
    <SidebarLayout
      sidebar={
        <SlideThumbnailList
          slides={slides}
          // 動きを減らす設定の人には滑らかに動かさないよう、behavior は右側の scroll-behavior にまかせる
          onSelect={(index) => slideRefs.current[index]?.scrollIntoView({ block: "start" })}
        />
      }
      // 下の余白は、画面の右下に重なる HTML 出力ボタン（下から 64px、高さ 128px）より上まで、最後のスライドをスクロールできるようにする
      contentClassName="bg-neutral-100 p-6 pb-56 motion-safe:scroll-smooth"
    >
      <div className="flex max-w-5xl flex-col gap-6">
        {slides.map((slide, index) => (
          <section
            key={slide.thumbnailUrl}
            ref={(element) => {
              slideRefs.current[index] = element;
            }}
            aria-label={`スライド ${index + 1}`}
            className="scroll-mt-6"
          >
            <div className="aspect-video bg-neutral-300" />
          </section>
        ))}
      </div>
      <button
        type="button"
        aria-label="HTML で出力"
        title="HTML で出力"
        disabled={exportHtmlDisabled}
        className="fixed right-16 bottom-16 flex size-32 cursor-pointer items-center justify-center rounded-full bg-zinc-600 text-white disabled:cursor-not-allowed disabled:opacity-50"
        onClick={onExportHtml}
      >
        <IconArrowBarUp className="size-12" />
      </button>
    </SidebarLayout>
  );
}
