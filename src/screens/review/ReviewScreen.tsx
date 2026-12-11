import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { Slide } from "@shared/presentation";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { IconFileExport, IconPlayerPlay } from "@tabler/icons-react";
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { SidebarLayout } from "../../components/SidebarLayout";
import { currentSlideIndex } from "./current-slide";
import { ExclamationCounts } from "./ExclamationCounts";
import { formatPresentationTime } from "./presentation-time";
import { reviewButtonClass } from "./review-button";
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

// 発表者用 URL では発表者用の表示、参加リンクでは「発表に戻る」と HTML 出力ボタンのない聴取者用の表示にする
export type ReviewScreenProps = ReviewContent &
  (
    | {
        view: "presenter";
        exportHtmlStatus: ExportHtmlStatus;
        onExportHtml: () => void;
        onResume: () => void;
      }
    | { view: "audience" }
  );

// HTML ファイルを作っている間は exporting、作れなかったら failed
export type ExportHtmlStatus = "idle" | "exporting" | "failed";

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
      // 上の行の縦の中心を、左の列の上の帯（高さ 64px）の中心にそろえる
      contentClassName="px-8 pt-3 pb-10"
    >
      <div ref={contentRef} className="flex flex-col gap-8">
        {/* ボタンのない表示でも下の位置を変えないよう、行の高さはボタンと同じ 40px に固める */}
        <div className="flex h-10 items-center gap-4">
          <p className="flex-1 text-xl font-bold tracking-[0.04em]">
            {formatPresentationTime(startedAt, timeOrigin, endedAt)}
          </p>
          {props.view === "presenter" && (
            <>
              {/* TODO: 作っている間と作れなかったときの表示は md に書かれていない。決まるまでの実装 */}
              {props.exportHtmlStatus === "failed" && (
                <p role="alert" className="shrink-0 text-sm font-bold text-error">
                  HTMLファイルを作れませんでした
                </p>
              )}
              <div className="flex items-center gap-2">
                <ResumeButton onResume={props.onResume} />
                <HtmlExportButton status={props.exportHtmlStatus} onExport={props.onExportHtml} />
              </div>
            </>
          )}
        </div>
        <ExclamationCounts counts={exclamationCounts} />
        <div className="h-99.5">{wordCloud}</div>
        {slides.map((slide, index) => (
          // 最後のまとまりにも画面の高さから上下の余白（pt-3、pb-10）を除いた高さを持たせ、画面の上まで動かせるようにする
          <div
            key={slide.imageUrl}
            className={index === slides.length - 1 ? "min-h-[calc(100dvh-52px)]" : undefined}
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

function ResumeButton({ onResume }: { onResume: () => void }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger className={reviewButtonClass}>
        <IconPlayerPlay aria-hidden="true" className="size-6" />
        発表に戻る
      </AlertDialog.Trigger>
      <ConfirmDialogPopup
        title="発表に戻りますか？"
        description="最後に出していたスライドから続けます"
        confirmLabel="発表に戻る"
        onConfirm={onResume}
      />
    </AlertDialog.Root>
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
    <button
      type="button"
      disabled={status === "exporting"}
      className={reviewButtonClass}
      onClick={onExport}
    >
      <IconFileExport aria-hidden className="size-6" />
      {status === "exporting" ? "作成中…" : "HTML出力"}
    </button>
  );
}
