import "@fontsource/noto-sans-jp/700.css";
import type { PresenterSlide } from "@shared/presentation";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { type ReactNode, useEffect, useEffectEvent, useState } from "react";
import { slideDirectionOf } from "../../features/display-window/slide-keys";
import { PresenterActions } from "./PresenterActions";
import { RecentExclamations, type RecentExclamation } from "./RecentExclamations";

export type PresenterToolScreenProps = {
  slides: readonly Pick<PresenterSlide, "imageUrl" | "script">[];
  currentSlide: number; // 1 始まり
  exclamations: readonly RecentExclamation[];
  // 開始前は null、計測中は「0:12」の形。経過時間の状態がまだ届いていない間は undefined で、場所だけを空けておく
  elapsedTime: string | null | undefined;
  joinUrl: string;
  wordCloud: ReactNode;
  onPreviousSlide: () => void;
  onNextSlide: () => void;
  onOpenDisplay: () => void;
  onCopyJoinLinkFailed: () => void;
  onStartTimer: () => void;
  onResetTimer: () => void;
  onEnd: () => void;
};

export function PresenterToolScreen({
  slides,
  currentSlide,
  exclamations,
  elapsedTime,
  joinUrl,
  wordCloud,
  onPreviousSlide,
  onNextSlide,
  onOpenDisplay,
  onCopyJoinLinkFailed,
  onStartTimer,
  onResetTimer,
  onEnd,
}: PresenterToolScreenProps) {
  const current = slides[currentSlide - 1];
  const next = slides[currentSlide];
  const previousSlide = currentSlide > 1 ? onPreviousSlide : undefined;
  const nextSlide = next ? onNextSlide : undefined;
  const [overlayOpen, setOverlayOpen] = useState(false);

  const handleSlideKey = useEffectEvent((event: KeyboardEvent) => {
    const direction = slideDirectionOf(event);
    if (direction === null) return;
    // フォーカス中のボタンに Space が届く前に止める。メニュー・確認中は止めず、背後のスライドも動かさない。
    if (overlayOpen) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "keydown") {
      if (direction === "previous") previousSlide?.();
      else nextSlide?.();
    }
  });
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => handleSlideKey(event);
    window.addEventListener("keydown", handleKey, true);
    window.addEventListener("keyup", handleKey, true);
    return () => {
      window.removeEventListener("keydown", handleKey, true);
      window.removeEventListener("keyup", handleKey, true);
    };
  }, []);

  return (
    <main
      lang="ja"
      aria-label="発表者ツール"
      className="grid min-h-dvh gap-4 bg-dark-bg p-4 text-dark-text antialiased md:h-dvh md:min-h-[28rem] md:grid-cols-[minmax(0,20fr)_minmax(0,9fr)]"
    >
      <div className="flex min-h-0 min-w-0 flex-col items-center gap-4">
        <div className="aspect-video min-h-0 w-full">
          {current && (
            <img
              src={current.imageUrl}
              alt={`現在のスライド ${currentSlide}`}
              className="size-full object-contain"
            />
          )}
        </div>
        <nav
          aria-label="スライドの切り替え"
          className="flex h-8 shrink-0 items-center gap-2 rounded-[9px] border border-dark-border bg-dark-surface px-2"
        >
          <button
            type="button"
            aria-label="前のスライド"
            disabled={!previousSlide}
            onClick={previousSlide}
            className="cursor-pointer disabled:cursor-default disabled:opacity-40"
          >
            <IconChevronLeft aria-hidden="true" className="size-6" />
          </button>
          <span className="text-center tabular-nums">
            <span className="tracking-[0.27em]">{currentSlide}/</span>
            <span className="tracking-[0.04em]">{slides.length}</span>
          </span>
          <button
            type="button"
            aria-label="次のスライド"
            disabled={!nextSlide}
            onClick={nextSlide}
            className="cursor-pointer disabled:cursor-default disabled:opacity-40"
          >
            <IconChevronRight aria-hidden="true" className="size-6" />
          </button>
        </nav>
        <div className="grid h-66 min-h-32 w-full grid-cols-2 gap-4 md:h-auto md:flex-1">
          <RecentExclamations items={exclamations} />
          <div className="min-h-0 min-w-0">{wordCloud}</div>
        </div>
      </div>
      <div className="flex min-h-0 min-w-0 flex-col gap-4">
        {next ? (
          <div className="aspect-video min-h-0 w-full">
            <img
              src={next.imageUrl}
              alt={`次のスライド ${currentSlide + 1}`}
              className="size-full object-contain"
            />
          </div>
        ) : (
          <div className="flex aspect-video min-h-0 w-full items-center justify-center rounded-xl border border-base-bg bg-dark-surface">
            <p className="text-dark-text/60">最後のスライドです</p>
          </div>
        )}
        <section
          aria-label="現在のスライドの台本"
          className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-base-bg bg-dark-surface p-6 text-[22px] leading-[1.6] tracking-[0.04em] wrap-anywhere whitespace-pre-wrap [line-break:strict]"
          key={currentSlide}
        >
          {current?.script}
        </section>
        <div className="flex shrink-0 items-stretch gap-5">
          {elapsedTime === null ? (
            <button
              type="button"
              className="h-22 min-w-0 flex-1 cursor-pointer rounded-xl border border-base-bg bg-dark-surface font-noto text-[26px] font-bold text-dark-text hover:border-dark-text focus-visible:outline-2 focus-visible:outline-secondary"
              onClick={onStartTimer}
            >
              発表計測スタート
            </button>
          ) : (
            <div className="@container flex h-22 min-w-0 flex-1 items-center justify-center rounded-xl border border-base-bg bg-dark-surface font-noto leading-none font-bold">
              {elapsedTime !== undefined && (
                <span
                  role="timer"
                  aria-label="経過時間"
                  className="text-[min(64px,28cqw)] tabular-nums"
                >
                  {elapsedTime}
                </span>
              )}
            </div>
          )}
          <PresenterActions
            joinUrl={joinUrl}
            onOpenDisplay={onOpenDisplay}
            onCopyJoinLinkFailed={onCopyJoinLinkFailed}
            onResetTimer={onResetTimer}
            onEnd={onEnd}
            onOverlayChange={setOverlayOpen}
          />
        </div>
      </div>
    </main>
  );
}
