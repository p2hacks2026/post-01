import "@fontsource/noto-sans-jp/700.css";
import type { PresenterSlide } from "@shared/presentation";
import { type ReactNode, useState } from "react";
import { SlideSwitcher } from "../../components/SlideSwitcher";
import type { SlideStep } from "../../features/display-window/slide-keys";
import { useSlideKeys } from "../../features/display-window/useSlideKeys";
import { PresenterActions, type PresenterOverlay } from "./PresenterActions";
import { PresenterScript } from "./PresenterScript";
import { PresenterTimer, type PresenterTimerProps } from "../../components/PresenterTimer";
import type { TextlessExclamationGroup } from "./recent-exclamations";
import { RecentExclamations, type RecentExclamation } from "./RecentExclamations";

export type PresenterToolScreenProps = {
  slides: readonly Pick<PresenterSlide, "imageUrl" | "script">[];
  currentSlide: number; // 1 始まり
  exclamations: readonly RecentExclamation[];
  textlessExclamations?: readonly TextlessExclamationGroup[];
  exclamationsLoading: boolean;
  elapsedTime: PresenterTimerProps["elapsedTime"];
  joinUrl: string;
  wordCloud: ReactNode;
  ending: boolean;
  onSwitchSlide: (step: SlideStep) => void;
  onOpenDisplay: () => void;
  onCopyJoinLinkFailed: () => void;
  onStartTimer: () => void;
  onResetTimer: () => void;
  onPrepare: () => void;
  onEnd: () => void;
};

export function PresenterToolScreen({
  slides,
  currentSlide,
  exclamations,
  textlessExclamations = [],
  exclamationsLoading,
  elapsedTime,
  joinUrl,
  wordCloud,
  ending,
  onSwitchSlide,
  onOpenDisplay,
  onCopyJoinLinkFailed,
  onStartTimer,
  onResetTimer,
  onPrepare,
  onEnd,
}: PresenterToolScreenProps) {
  const current = slides[currentSlide - 1];
  const next = slides[currentSlide];
  // メニューと確認は続けて開閉が届くので、どれが開いているかを名前ごとに持つ
  const [openOverlays, setOpenOverlays] = useState<ReadonlySet<PresenterOverlay>>(new Set());

  // メニュー・確認中はキーを止めず、背後のスライドも動かさない
  useSlideKeys({ keys: "presenterTool", onSwitchSlide, paused: openOverlays.size > 0 });

  return (
    <main
      lang="ja"
      aria-label="発表者ツール"
      className="grid h-dvh min-h-160 min-w-320 grid-cols-[minmax(0,20fr)_minmax(0,9fr)] gap-4 bg-dark-bg p-4 text-dark-text antialiased"
    >
      <div className="flex min-h-0 min-w-0 flex-col items-center gap-4">
        <div className="relative aspect-video min-h-0 w-full">
          {current && (
            <img
              src={current.imageUrl}
              alt={`現在のスライド ${currentSlide}`}
              className="size-full object-contain"
            />
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label="次のスライドへ進む"
            onClick={() => onSwitchSlide("next")}
            className="absolute inset-0 outline-none"
          />
        </div>
        <SlideSwitcher
          slideNumber={currentSlide}
          lastSlideNumber={slides.length}
          onPrevious={() => onSwitchSlide("previous")}
          onNext={() => onSwitchSlide("next")}
        />
        <div className="grid min-h-60 w-full flex-1 grid-cols-2 gap-4">
          <RecentExclamations
            items={exclamations}
            textlessItems={textlessExclamations}
            loading={exclamationsLoading}
          />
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
        <PresenterScript script={current?.script} slideNumber={currentSlide} />
        <div className="flex shrink-0 items-stretch gap-5">
          <PresenterTimer elapsedTime={elapsedTime} onStart={onStartTimer} />
          <PresenterActions
            joinUrl={joinUrl}
            ending={ending}
            onOpenDisplay={onOpenDisplay}
            onCopyJoinLinkFailed={onCopyJoinLinkFailed}
            onResetTimer={onResetTimer}
            onPrepare={onPrepare}
            onEnd={onEnd}
            onOverlayChange={(overlay, open) =>
              setOpenOverlays((current) => {
                const next = new Set(current);
                if (open) next.add(overlay);
                else next.delete(overlay);
                return next;
              })
            }
          />
        </div>
      </div>
    </main>
  );
}
