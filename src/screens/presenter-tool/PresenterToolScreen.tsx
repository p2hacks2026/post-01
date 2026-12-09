import {
  IconChevronLeft,
  IconChevronRight,
  IconCopy,
  IconRotateClockwise,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { ExclamationIcon } from "./ExclamationIcon";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "./mock-exclamation-kinds";

const KIND_COLORS = Object.fromEntries(
  EXCLAMATION_KINDS.map((kind) => [kind.id, kind.color]),
) as Record<ExclamationKindId, string>;

const COPIED_MESSAGE_DURATION_MS = 2000;

export type PresenterToolSlide = { imageUrl: string; script: string };

export type PresenterToolExclamation = {
  id: string;
  kind: ExclamationKindId;
  // null のときは「匿名」と出す
  username: string | null;
  text: string | null;
  // 表示する形にした時間（「00:12」など）
  time: string;
};

export type PresenterToolTimer =
  | { state: "notStarted" }
  | { state: "running"; elapsedTime: string };

type PresenterToolScreenProps = {
  slides: PresenterToolSlide[];
  // 1 から slides.length までの番号
  currentSlide: number;
  // 届いた順（古いものが先）に渡す。画面では新しいものを上にして出す
  exclamations: PresenterToolExclamation[];
  timer: PresenterToolTimer;
  joinUrl: string;
  // 操作が失敗したことを出す。null のときは何も出さない
  errorMessage: string | null;
  // 最初のスライドでの前へと、最後のスライドでの次へでは呼ばれない。この判定は渡された currentSlide で行う
  onPreviousSlide: () => void;
  onNextSlide: () => void;
  onStartTimer: () => void;
  onResetTimer: () => void;
};

export function PresenterToolScreen({
  slides,
  currentSlide,
  exclamations,
  timer,
  joinUrl,
  errorMessage,
  onPreviousSlide,
  onNextSlide,
  onStartTimer,
  onResetTimer,
}: PresenterToolScreenProps) {
  const current = slides[currentSlide - 1]!;
  const next = slides[currentSlide];
  const hasPrevious = currentSlide > 1;
  const hasNext = next !== undefined;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Alt や Cmd との組み合わせは、ブラウザーの戻る・進むに使われる
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowRight" || event.key === " ") {
        // Space の既定の動き（フォーカスのあるボタンを押す、スクロールする）を止める
        event.preventDefault();
        if (hasNext) onNextSlide();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (hasPrevious) onPreviousSlide();
      }
    }
    // Firefox は Space を離したときにボタンを押すので、keyup でも止める
    function handleKeyUp(event: KeyboardEvent) {
      if (event.key === " ") event.preventDefault();
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [hasNext, hasPrevious, onNextSlide, onPreviousSlide]);

  return (
    <main className="relative grid h-dvh grid-cols-[minmax(0,960fr)_minmax(0,432fr)] grid-rows-1 gap-4 bg-dark-bg p-4 text-dark-text">
      {errorMessage !== null && (
        <p
          role="alert"
          className="absolute top-8 left-1/2 z-10 -translate-x-1/2 rounded-lg bg-primary px-4 py-2 font-bold text-white"
        >
          {errorMessage}
        </p>
      )}
      <div className="flex min-h-0 flex-col items-center gap-4">
        <div className="aspect-video w-full shrink-0">
          <img
            src={current.imageUrl}
            alt={`${currentSlide} 枚目のスライド`}
            className="size-full bg-black object-contain"
          />
        </div>
        <div className="flex h-8 shrink-0 items-center rounded-lg border border-dark-border bg-dark-surface">
          <button
            type="button"
            aria-label="前のスライド"
            disabled={!hasPrevious}
            onClick={onPreviousSlide}
            className="flex size-8 items-center justify-center disabled:opacity-30"
          >
            <IconChevronLeft className="size-6" />
          </button>
          <p className="min-w-15 text-center font-bold tabular-nums">
            {currentSlide} / {slides.length}
          </p>
          <button
            type="button"
            aria-label="次のスライド"
            disabled={!hasNext}
            onClick={onNextSlide}
            className="flex size-8 items-center justify-center disabled:opacity-30"
          >
            <IconChevronRight className="size-6" />
          </button>
        </div>
        <div className="grid min-h-0 w-full flex-1 grid-cols-2 grid-rows-1 gap-4">
          <section className="flex min-h-0 flex-col gap-3 rounded-xl border border-dark-border bg-dark-surface p-4">
            <h2 className="text-xs font-bold">みんなの新着！</h2>
            <ExclamationList exclamations={exclamations} />
          </section>
          <section className="flex min-h-0 flex-col gap-3 rounded-xl border border-dark-border bg-dark-surface p-4">
            <h2 className="text-xs font-bold">みんなの注目！</h2>
          </section>
        </div>
      </div>
      <div className="flex min-h-0 flex-col gap-4">
        <div className="aspect-video w-full shrink-0">
          {next ? (
            <img
              src={next.imageUrl}
              alt={`${currentSlide + 1} 枚目のスライド`}
              className="size-full bg-black object-contain"
            />
          ) : (
            <p className="flex size-full items-center justify-center rounded-xl border border-dark-border bg-dark-surface text-light-text-muted">
              次のスライドはありません
            </p>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-dark-border bg-dark-surface p-6">
          <p className="text-[22px] leading-[1.6] tracking-[0.04em] break-words whitespace-pre-wrap">
            {current.script}
          </p>
        </div>
        {timer.state === "notStarted" ? (
          <button
            type="button"
            onClick={onStartTimer}
            className="h-34 shrink-0 rounded-xl border border-dark-border bg-dark-surface text-4xl font-bold"
          >
            発表計測スタート
          </button>
        ) : (
          <div className="flex h-34 shrink-0 gap-4">
            <p className="flex flex-1 items-center justify-center rounded-xl border border-dark-border bg-dark-surface text-[86px] font-bold tabular-nums">
              {timer.elapsedTime}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                aria-label="経過時間をリセット"
                onClick={onResetTimer}
                className="flex size-10 items-center justify-center rounded-lg border border-dark-border bg-dark-surface"
              >
                <IconRotateClockwise className="size-6" />
              </button>
              <JoinUrlCopyButton joinUrl={joinUrl} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function ExclamationList({ exclamations }: { exclamations: PresenterToolExclamation[] }) {
  if (exclamations.length === 0) {
    return <p className="text-sm text-light-text-muted">「！」はまだありません</p>;
  }

  return (
    <ul className="flex min-h-0 flex-col gap-4 overflow-y-auto">
      {exclamations.toReversed().map((exclamation) => {
        const color = KIND_COLORS[exclamation.kind];
        return (
          <li key={exclamation.id} className="flex items-center gap-3">
            <ExclamationIcon color={color} />
            <div className="flex min-w-0 flex-col gap-1">
              <p className="flex items-baseline gap-1.5" style={{ color }}>
                <span className="truncate text-[11px]">{exclamation.username ?? "匿名"}</span>
                <span className="text-[8px] tabular-nums">{exclamation.time}</span>
              </p>
              {exclamation.text !== null && (
                <p className="text-lg font-bold break-words">{exclamation.text}</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function JoinUrlCopyButton({ joinUrl }: { joinUrl: string }) {
  // 押すたびに表示の時間を数え直すよう、フラグではなく押した時刻を持つ
  const [copiedAt, setCopiedAt] = useState<number | null>(null);

  useEffect(() => {
    if (copiedAt === null) return;
    const timeoutId = setTimeout(() => setCopiedAt(null), COPIED_MESSAGE_DURATION_MS);
    return () => clearTimeout(timeoutId);
  }, [copiedAt]);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="参加リンクをコピー"
        onClick={async () => {
          await navigator.clipboard.writeText(joinUrl);
          setCopiedAt(Date.now());
        }}
        className="flex size-10 items-center justify-center rounded-lg border border-dark-border bg-dark-surface"
      >
        <IconCopy className="size-6" />
      </button>
      <output className="absolute top-1/2 right-full mr-2 -translate-y-1/2 rounded-md bg-dark-text px-2 py-1 text-sm whitespace-nowrap text-dark-bg empty:hidden">
        {copiedAt !== null ? "コピーしました" : ""}
      </output>
    </div>
  );
}
