import "@fontsource/noto-sans-jp/700.css";
import type { Exclamation, ReactionCounts } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { Slide } from "@shared/presentation";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { IconArrowBackUp, IconFileExport } from "@tabler/icons-react";
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { SidebarLayout } from "../../components/SidebarLayout";
import { CopyJoinLinkButton } from "../../features/presentation-links/CopyJoinLinkButton";
import { currentSlideIndex } from "./current-slide";
import { ExclamationCounts } from "./ExclamationCounts";
import { formatPresentationTime } from "./presentation-time";
import { reviewButtonClass } from "./review-button";
import { ReviewSlideList } from "./ReviewSlideList";
import { SlideSection } from "./SlideSection";

// reactionCounts はコメントに付いたリアクションの件数。0件の種類はキーがない
export type ReviewExclamation = Exclamation & { reactionCounts: ReactionCounts };

// exclamations はそのスライドの「！」で、送信時刻の古い順に並ぶ
export type ReviewSlide = Slide & { exclamations: readonly ReviewExclamation[] };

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
// 参加リンクのコピーボタンはどちらの表示にも置く
export type ReviewScreenProps = ReviewContent & {
  joinUrl: string;
  onCopyJoinLinkFailed: () => void;
} & (
    | {
        view: "presenter";
        exportHtmlStatus: ExportHtmlStatus;
        onExportHtml: () => void;
        onResume: () => void;
      }
    | { view: "audience" }
  );

// HTML ファイルを作っている間は exporting で、done は画像を入れ終えたスライドの枚数
export type ExportHtmlStatus =
  | { kind: "idle" }
  | { kind: "exporting"; done: number; total: number };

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
  const time = formatPresentationTime(startedAt, timeOrigin, endedAt);
  const sectionIdPrefix = useId();
  const [selectedExclamationId, setSelectedExclamationId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const sectionId = useCallback(
    (index: number) => `${sectionIdPrefix}-slide-${index + 1}`,
    [sectionIdPrefix],
  );

  // 見出しの行と画像はスクロールする場所の上の余白のすぐ下に止まるので、その位置を線にして、止まっているまとまりを求める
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
        {/* 下の位置を変えないよう、行の高さはボタンと同じ 40px に固め、入りきらない日付は「…」で切る */}
        <div className="flex h-10 items-center gap-4">
          <p className="min-w-0 flex-1 truncate text-xl font-bold tracking-[0.04em]" title={time}>
            {time}
          </p>
          <div className="flex items-center gap-2">
            {props.view === "presenter" && (
              <>
                <ResumeButton onResume={props.onResume} />
                <HtmlExportButton status={props.exportHtmlStatus} onExport={props.onExportHtml} />
              </>
            )}
            <CopyJoinLinkButton
              joinUrl={props.joinUrl}
              className={reviewButtonClass}
              onCopyFailed={props.onCopyJoinLinkFailed}
            />
          </div>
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
              slideCount={slides.length}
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
        <IconArrowBackUp aria-hidden="true" className="size-6" />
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
  // 数字の文字のファイルはワードクラウドでは読み込まれないので、押した直後に代わりの書体で描かれないよう先に読み込む
  useEffect(() => {
    document.fonts.load('700 16px "Noto Sans JP"', "0123456789 /").catch(() => {});
  }, []);
  return (
    <button
      type="button"
      disabled={status.kind === "exporting"}
      className={reviewButtonClass}
      onClick={onExport}
    >
      <IconFileExport aria-hidden className="size-6" />
      {status.kind === "exporting" ? (
        <ExportProgress done={status.done} total={status.total} />
      ) : (
        "HTML出力"
      )}
    </button>
  );
}

// 枚数が増えてもボタンの幅が変わらないよう、最後の枚数の文で幅を取っておく
// 数字は幅のそろう Noto Sans JP で書き、数が進んでも文字が左右に動かないようにする
function ExportProgress({ done, total }: { done: number; total: number }) {
  const label = (count: number) => (
    <>
      作成中 <span className="font-noto">{`${count} / ${total}`}</span>ページ
    </>
  );
  return (
    <span className="grid">
      <span aria-hidden className="invisible [grid-area:1/1]">
        {label(total)}
      </span>
      <span className="[grid-area:1/1]">{label(done)}</span>
    </span>
  );
}
