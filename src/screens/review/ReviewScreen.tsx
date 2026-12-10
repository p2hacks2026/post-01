import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { Slide } from "@shared/presentation";
import { IconFileExport } from "@tabler/icons-react";
import { useId, useState } from "react";
import { SidebarLayout } from "../../components/SidebarLayout";
import { ExclamationCounts } from "./ExclamationCounts";
import { ReviewSlideList } from "./ReviewSlideList";
import { SlideSection } from "./SlideSection";

// exclamations はそのスライドの「！」で、送信時刻の古い順に並ぶ
export type ReviewSlide = Slide & { exclamations: readonly Exclamation[] };

export type ReviewScreenProps = {
  presentationName: string;
  presenterName: string;
  // 発表の開始と終了の時刻（Unix 時刻のミリ秒）
  startedAt: number;
  endedAt: number;
  slides: readonly ReviewSlide[];
  timeOrigin: number;
  exclamationCounts: Record<ExclamationKindId, number>;
  exportHtmlStatus: ExportHtmlStatus;
  onExportHtml: () => void;
};

// HTML ファイルを作っている間は exporting、作れなかったら failed
export type ExportHtmlStatus = "idle" | "exporting" | "failed";

function formatClock(date: Date) {
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatPresentationTime(startedAt: number, endedAt: number) {
  const start = new Date(startedAt);
  return `${start.getMonth() + 1}月${start.getDate()}日 ${formatClock(start)}~${formatClock(new Date(endedAt))}`;
}

export function ReviewScreen({
  presentationName,
  presenterName,
  startedAt,
  endedAt,
  slides,
  timeOrigin,
  exclamationCounts,
  exportHtmlStatus,
  onExportHtml,
}: ReviewScreenProps) {
  const sectionIdPrefix = useId();
  const [selectedExclamationId, setSelectedExclamationId] = useState<string | null>(null);

  const sectionId = (index: number) => `${sectionIdPrefix}-slide-${index + 1}`;

  function scrollToSlide(index: number) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(sectionId(index))
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  return (
    <SidebarLayout
      tone="dark"
      initialSidebarWidth={288}
      header={
        <div className="flex min-w-0 flex-col gap-1 font-bold">
          <h1 className="truncate text-xl">{presentationName}</h1>
          <p className="truncate text-base text-dark-text-muted">{presenterName}</p>
        </div>
      }
      sidebar={<ReviewSlideList slides={slides} onSelect={scrollToSlide} />}
      contentClassName="px-8 py-10"
    >
      <div className="flex flex-col gap-8">
        <div className="flex items-center gap-4">
          <p className="flex-1 text-[32px] font-bold tracking-[0.04em]">
            {formatPresentationTime(startedAt, endedAt)}
          </p>
          {/* TODO: 作っている間と作れなかったときの表示は md に書かれていない。決まるまでの実装 */}
          {exportHtmlStatus === "failed" && (
            <p role="alert" className="shrink-0 text-sm font-bold text-error">
              HTMLファイルを作れませんでした
            </p>
          )}
          <button
            type="button"
            disabled={exportHtmlStatus === "exporting"}
            className="flex h-10 shrink-0 items-center gap-2.5 rounded-[7px] border border-dark-border bg-dark-surface p-2 font-bold disabled:opacity-50"
            onClick={onExportHtml}
          >
            <IconFileExport aria-hidden className="size-6" />
            {exportHtmlStatus === "exporting" ? "作成中…" : "HTML出力"}
          </button>
        </div>
        <ExclamationCounts counts={exclamationCounts} />
        {/* TODO: #60 のワードクラウドの部品が入ったら、ここに置く（#144） */}
        <section className="h-99.5 rounded-xl border border-dark-border bg-dark-surface p-12">
          <h2 className="text-base font-bold">みんなの注目！</h2>
        </section>
        {slides.map((slide, index) => (
          <SlideSection
            key={slide.imageUrl}
            id={sectionId(index)}
            slideNumber={index + 1}
            slide={slide}
            timeOrigin={timeOrigin}
            selectedId={selectedExclamationId}
            onSelectExclamation={(id) =>
              setSelectedExclamationId((current) => (current === id ? null : id))
            }
          />
        ))}
      </div>
    </SidebarLayout>
  );
}
