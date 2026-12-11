import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { Slide } from "@shared/presentation";
import { IconFileExport } from "@tabler/icons-react";
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { SidebarLayout } from "../../components/SidebarLayout";
import { currentSlideIndex } from "./current-slide";
import { ExclamationCounts } from "./ExclamationCounts";
import { ReviewSlideList } from "./ReviewSlideList";
import { SlideSection } from "./SlideSection";

// exclamations はそのスライドの「！」で、送信時刻の古い順に並ぶ
export type ReviewSlide = Slide & { exclamations: readonly Exclamation[] };

// 発表者用と聴取者用の表示で共通の props
export type ReviewContent = {
  presentationName: string;
  presenterName: string;
  // 発表の開始と終了の時刻（Unix 時刻のミリ秒）
  startedAt: number;
  endedAt: number;
  slides: readonly ReviewSlide[];
  timeOrigin: number;
  exclamationCounts: Record<ExclamationKindId, number>;
  // 「みんなの注目！」に置くワードクラウド
  wordCloud: ReactNode;
};

// 発表者用 URL では発表者用の表示、参加リンクでは HTML 出力ボタンのない聴取者用の表示にする
export type ReviewScreenProps = ReviewContent &
  (
    | { view: "presenter"; exportHtmlStatus: ExportHtmlStatus; onExportHtml: () => void }
    | { view: "audience" }
  );

// HTML ファイルを作っている間は exporting で、done は画像を入れ終えたスライドの枚数。作れなかったら failed
export type ExportHtmlStatus =
  | { kind: "idle" }
  | { kind: "exporting"; done: number; total: number }
  | { kind: "failed" };

function formatClock(date: Date) {
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatPresentationTime(startedAt: number, endedAt: number) {
  const start = new Date(startedAt);
  return `${start.getMonth() + 1}月${start.getDate()}日 ${formatClock(start)}~${formatClock(new Date(endedAt))}`;
}

export function ReviewScreen(props: ReviewScreenProps) {
  const {
    presentationName,
    presenterName,
    startedAt,
    endedAt,
    slides,
    timeOrigin,
    exclamationCounts,
    wordCloud,
  } = props;
  const sectionIdPrefix = useId();
  const [selectedExclamationId, setSelectedExclamationId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const sectionId = useCallback(
    (index: number) => `${sectionIdPrefix}-slide-${index + 1}`,
    [sectionIdPrefix],
  );

  // 画像はスクロールする場所の上の余白のすぐ下に止まるので、その位置を線にして、止まっているまとまりを求める
  useEffect(() => {
    const scroller = contentRef.current?.parentElement;
    if (!scroller) return;
    const update = () => {
      const line =
        scroller.getBoundingClientRect().top + parseFloat(getComputedStyle(scroller).paddingTop);
      const tops = slides.map(
        (_, index) =>
          document.getElementById(sectionId(index))?.getBoundingClientRect().top ?? Infinity,
      );
      setCurrentIndex(currentSlideIndex(tops, line));
    };
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      scroller.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [slides, sectionId]);

  function scrollToSlide(index: number) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(sectionId(index))
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  return (
    <SidebarLayout
      tone="dark"
      headerSize="regular"
      initialSidebarWidth={288}
      header={
        <div className="flex min-w-0 flex-col gap-1 px-6 font-bold">
          <h1 className="truncate text-xl">{presentationName}</h1>
          <p className="truncate text-base text-dark-text-muted">{presenterName}</p>
        </div>
      }
      sidebar={
        <ReviewSlideList slides={slides} currentIndex={currentIndex} onSelect={scrollToSlide} />
      }
      contentClassName="px-8 py-10"
    >
      <div ref={contentRef} className="flex flex-col gap-8">
        <div className="flex items-center gap-4">
          <p className="flex-1 text-[32px] font-bold tracking-[0.04em]">
            {formatPresentationTime(startedAt, endedAt)}
          </p>
          {props.view === "presenter" && (
            <HtmlExportButton status={props.exportHtmlStatus} onExport={props.onExportHtml} />
          )}
        </div>
        <ExclamationCounts counts={exclamationCounts} />
        <div className="h-99.5">{wordCloud}</div>
        {slides.map((slide, index) => (
          // 最後のまとまりにも画面の高さから上下の余白（py-10）を除いた高さを持たせ、画面の上まで動かせるようにする
          <div
            key={slide.imageUrl}
            className={index === slides.length - 1 ? "min-h-[calc(100dvh-80px)]" : undefined}
          >
            <SlideSection
              id={sectionId(index)}
              slideNumber={index + 1}
              slide={slide}
              timeOrigin={timeOrigin}
              selectedId={selectedExclamationId}
              onSelectExclamation={(id) =>
                setSelectedExclamationId((current) => (current === id ? null : id))
              }
            />
          </div>
        ))}
      </div>
    </SidebarLayout>
  );
}

function HtmlExportButton({
  status,
  onExport,
}: {
  status: ExportHtmlStatus;
  onExport: () => void;
}) {
  return (
    <>
      {/* TODO: 作れなかったときの表示は md に書かれていない。決まるまでの実装 */}
      {status.kind === "failed" && (
        <p role="alert" className="shrink-0 text-sm font-bold text-error">
          HTMLファイルを作れませんでした
        </p>
      )}
      <button
        type="button"
        disabled={status.kind === "exporting"}
        className="flex h-10 shrink-0 items-center gap-2.5 rounded-[7px] border border-dark-border bg-dark-surface p-2 font-bold"
        onClick={onExport}
      >
        <IconFileExport aria-hidden className="size-6" />
        {status.kind === "exporting" ? (
          <ExportProgress done={status.done} total={status.total} />
        ) : (
          "HTML出力"
        )}
      </button>
    </>
  );
}

// 枚数が増えてもボタンの幅が変わらないよう、最後の枚数の文で幅を取っておく
function ExportProgress({ done, total }: { done: number; total: number }) {
  const label = (count: number) => `作成中 ${count} / ${total}ページ`;
  return (
    <span className="grid tabular-nums">
      <span aria-hidden className="invisible [grid-area:1/1]">
        {label(total)}
      </span>
      <span className="[grid-area:1/1]">{label(done)}</span>
    </span>
  );
}
