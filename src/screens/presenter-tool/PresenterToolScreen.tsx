import "@fontsource/noto-sans-jp/700.css";
import type { PresenterSlide } from "@shared/presentation";
import { type ReactNode, useState } from "react";
import { SlideSwitcher } from "../../components/SlideSwitcher";
import { useSlideKeys } from "../../features/display-window/useSlideKeys";
import { PresenterActions } from "./PresenterActions";
import { presenterButtonBaseClass } from "./presenter-button";
import { RecentExclamations, type RecentExclamation } from "./RecentExclamations";

export type PresenterToolScreenProps = {
  slides: readonly Pick<PresenterSlide, "imageUrl" | "script">[];
  currentSlide: number; // 1 始まり
  exclamations: readonly RecentExclamation[];
  // 開始前は null、計測中は「00:12」の形。経過時間の状態がまだ届いていない間は undefined で、場所だけを空けておく
  elapsedTime: string | null | undefined;
  joinUrl: string;
  wordCloud: ReactNode;
  onPreviousSlide: () => void;
  onNextSlide: () => void;
  onOpenDisplay: () => void;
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
  onStartTimer,
  onResetTimer,
  onEnd,
}: PresenterToolScreenProps) {
  const current = slides[currentSlide - 1];
  const next = slides[currentSlide];
  const [overlayOpen, setOverlayOpen] = useState(false);

  // メニュー・確認中はキーを止めず、背後のスライドも動かさない
  useSlideKeys({
    slideNumber: currentSlide,
    lastSlideNumber: slides.length,
    onPrevious: onPreviousSlide,
    onNext: onNextSlide,
    paused: overlayOpen,
  });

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
        <SlideSwitcher
          slideNumber={currentSlide}
          lastSlideNumber={slides.length}
          onPrevious={onPreviousSlide}
          onNext={onNextSlide}
        />
        <div className="grid h-66 min-h-32 w-full grid-cols-2 gap-4 md:h-auto md:flex-1">
          <RecentExclamations key={currentSlide} items={exclamations} />
          <div className="min-h-0 min-w-0">{wordCloud}</div>
        </div>
      </div>
      <div className="flex min-h-0 min-w-0 flex-col gap-4">
        <div className="flex aspect-video min-h-0 w-full items-center justify-center">
          {next ? (
            <img
              src={next.imageUrl}
              alt={`次のスライド ${currentSlide + 1}`}
              className="size-full object-contain"
            />
          ) : (
            // TODO: 最終スライドのデザインが決まったら、次がないことの表示を合わせる。
            <p>次のスライドはありません</p>
          )}
        </div>
        <section
          aria-label="現在のスライドの台本"
          className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-base-bg bg-dark-surface p-6 text-[22px] leading-[1.6] tracking-[0.04em] wrap-anywhere whitespace-pre-wrap [line-break:strict]"
          key={currentSlide}
        >
          {current?.script}
        </section>
        <div className="flex shrink-0 items-stretch gap-5">
          {elapsedTime === null ? (
            // TODO: 開始前のボタンの見た目は Figma にないので、仮に経過時間の枠と同じ大きさで、
            // 「参加リンク」「終了」ボタンと同じ見た目にしている。デザインが決まったら合わせる。
            <button
              type="button"
              className={`${presenterButtonBaseClass} h-22 min-w-0 flex-1 font-noto`}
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
            onResetTimer={onResetTimer}
            onEnd={onEnd}
            onOverlayChange={setOverlayOpen}
          />
        </div>
      </div>
    </main>
  );
}
