import { hasPosition, type Exclamation } from "@shared/exclamation";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { isInSlide, toSlideRatio } from "./position";
import {
  SLIDE_GAP,
  closestSlideForScrollTop,
  scrollTopForSlide,
  slideScrollKeyDelta,
} from "./slide-reel-scroll";
import { SlideExclamation } from "./SlideExclamation";
import type { ExclamationBubbles } from "./useExclamationBubbles";

// スライドの下端と種類のバーの間の余白（Figma 1366:6731 / 1366:7219: 744 - 731.5 = 12.5px）
const DEFAULT_FOOTER_GAP = 12;
const DEFAULT_FOOTER_HEIGHT = 78;
// 画面下端に最低限残す余白
const BOTTOM_BREATHING_SPACE = 20;
// プログラムによるスムーズスクロール完了を待つフォールバック時間（scrollend 非対応環境向け）
const PROGRAMMATIC_SCROLL_IDLE_MS = 160;
const PROGRAMMATIC_SCROLL_TOLERANCE_PX = 2;

// Figma 1366:6731 / 1366:7219 の前後スライドの暗グラデーション（実スライド画像上で上下対称に溶かす）
const ABOVE_SLIDE_FADE =
  "linear-gradient(180deg, rgb(30, 30, 30) 0%, rgb(30, 30, 30) 92.2%, rgba(30, 30, 30, 0.895) 95.7%, rgba(30, 30, 30, 0.68) 100%)";
const BELOW_SLIDE_FADE =
  "linear-gradient(180deg, rgba(30, 30, 30, 0.68) 0%, rgba(30, 30, 30, 0.895) 4.3%, rgb(30, 30, 30) 7.8%, rgb(30, 30, 30) 100%)";

export type CommentSlideReelSlide = {
  slideNumber: number;
  imageUrl: string;
};

export type CommentSlideReelProps = {
  // 発表者が出した分のスライド（1..maxShownSlide）
  slides: readonly CommentSlideReelSlide[];
  // 聴取者がいま見ているスライド番号（1 始まり）
  viewingSlide: number;
  // 発表者がいま出しているスライド番号（赤枠と「現在のスライド」ラベルを付ける対象）
  presenterSlide: number | null;
  // 各スライド上の「！」（slideNumber ごとに振り分けて表示する）
  exclamations: readonly Exclamation[];
  bubbles: ExclamationBubbles;
  // スクロールや ↑ ↓ で見ているスライドが切り替わったときに呼ぶ
  onViewingSlideChange: (slideNumber: number) => void;
  // スライドまたは背景を押したときに呼ぶ。point と slide は画面の座標で渡す
  onBackgroundPress: (point: { x: number; y: number }, slide: DOMRect, slideNumber: number) => void;
  onExclamationPress: (id: string) => void;
  // 見ているスライド上のカーソル位置（割合）。スライド外に出たときは null
  onCursorPositionChange?: (position: { x: number; y: number } | null) => void;
  // 入力中や送信中など、↑ ↓ キーでのスライド移動を止めたいとき true
  keyboardNavigationDisabled?: boolean;
  // スライドの下に置く部品（種類のバー）と、その右に置く部品（「最新のスライドに戻る」ボタン）
  footer: ReactNode;
  footerAction?: ReactNode;
  footerGap?: number;
  footerHeight?: number;
  // 見ているスライドの上に重ねる要素（自分が送った吹き出しや入力の枠など）
  renderSlideOverlay?: (slideNumber: number) => ReactNode;
  children?: ReactNode;
};

// 発表者が出した分のスライドを縦に並べ、ネイティブ慣性スクロール（scroll-snap-type: y proximity）と
// ↑ ↓ キーで任意のスライドへ行けるリール
export function CommentSlideReel({
  slides,
  viewingSlide,
  presenterSlide,
  exclamations,
  bubbles,
  onViewingSlideChange,
  onBackgroundPress,
  onExclamationPress,
  onCursorPositionChange,
  keyboardNavigationDisabled = false,
  footer,
  footerAction,
  footerGap = DEFAULT_FOOTER_GAP,
  footerHeight = DEFAULT_FOOTER_HEIGHT,
  renderSlideOverlay,
  children,
}: CommentSlideReelProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const programmaticTargetTopRef = useRef<number | null>(null);
  const programmaticIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // ユーザー自身のスクロールで通知したスライド番号（親からの反映で再スクロールしないために保持）
  const lastUserReportedSlideRef = useRef<number | null>(null);
  const previousViewingSlideRef = useRef<number | null>(null);
  const hasInitialAlignedRef = useRef(false);

  const reservedVertical = 2 * (footerGap + footerHeight + BOTTOM_BREATHING_SPACE);

  const measureStep = () => {
    const firstSlide = slides[0];
    if (firstSlide === undefined) return 0;
    const element = slideRefs.current.get(firstSlide.slideNumber);
    if (element === undefined || element.offsetHeight <= 0) return 0;
    return element.offsetHeight + SLIDE_GAP;
  };

  const clearProgrammaticScroll = () => {
    programmaticTargetTopRef.current = null;
    if (programmaticIdleTimerRef.current !== null) {
      clearTimeout(programmaticIdleTimerRef.current);
      programmaticIdleTimerRef.current = null;
    }
  };

  const scheduleProgrammaticIdleClear = () => {
    if (programmaticIdleTimerRef.current !== null) {
      clearTimeout(programmaticIdleTimerRef.current);
    }
    programmaticIdleTimerRef.current = setTimeout(() => {
      programmaticTargetTopRef.current = null;
      programmaticIdleTimerRef.current = null;
    }, PROGRAMMATIC_SCROLL_IDLE_MS);
  };

  const scrollToSlide = useEffectEvent((targetSlide: number, smooth: boolean) => {
    const container = scrollContainerRef.current;
    if (container === null) return;
    const step = measureStep();
    if (step <= 0) return;
    const targetTop = scrollTopForSlide(targetSlide, step);

    if (!smooth || Math.abs(container.scrollTop - targetTop) < 1) {
      clearProgrammaticScroll();
      container.scrollTop = targetTop;
      return;
    }

    programmaticTargetTopRef.current = targetTop;
    scheduleProgrammaticIdleClear();
    if (typeof container.scrollTo === "function") {
      container.scrollTo({ top: targetTop, behavior: "smooth" });
    } else {
      container.scrollTop = targetTop;
      clearProgrammaticScroll();
    }
  });

  // 初期描画時は即座に合わせ、外部からのスライド変更（自動追従・戻るボタン・↑ ↓）はスムーズスクロールで動かす
  useLayoutEffect(() => {
    if (!hasInitialAlignedRef.current) {
      if (slides.length === 0) return;
      hasInitialAlignedRef.current = true;
      previousViewingSlideRef.current = viewingSlide;
      scrollToSlide(viewingSlide, false);
      return;
    }

    if (previousViewingSlideRef.current === viewingSlide) return;
    previousViewingSlideRef.current = viewingSlide;

    if (lastUserReportedSlideRef.current === viewingSlide) {
      lastUserReportedSlideRef.current = null;
      return;
    }
    lastUserReportedSlideRef.current = null;
    scrollToSlide(viewingSlide, true);
  }, [viewingSlide, slides.length]);

  // 画面リサイズ時に見ているスライドが中央からずれないよう即座に追従させる
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (programmaticTargetTopRef.current !== null) return;
      scrollToSlide(viewingSlide, false);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [viewingSlide]);

  // scrollend 対応環境ではプログラムによるスムーズスクロール終了を即座に検知する
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container === null) return;
    const handleScrollEnd = () => {
      if (programmaticTargetTopRef.current !== null) {
        clearProgrammaticScroll();
      }
    };
    container.addEventListener("scrollend", handleScrollEnd);
    return () => container.removeEventListener("scrollend", handleScrollEnd);
  }, []);

  // アンマウント時のタイマー後片付け
  useEffect(() => clearProgrammaticScroll, []);

  // ↑ ↓ キーで前後のスライドへスムーズに移動する
  const handleWindowKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || keyboardNavigationDisabled || slides.length <= 1) return;
    const delta = slideScrollKeyDelta(event);
    if (delta === 0) return;
    event.preventDefault();
    const nextSlide = Math.min(slides.length, Math.max(1, viewingSlide + delta));
    if (nextSlide === viewingSlide) return;
    lastUserReportedSlideRef.current = null;
    onViewingSlideChange(nextSlide);
  });

  useEffect(() => {
    window.addEventListener("keydown", handleWindowKeyDown);
    return () => window.removeEventListener("keydown", handleWindowKeyDown);
  }, []);

  // スクロール中は画面中央にいちばん近いスライドを現在閲覧スライドとして追跡する
  function handleScroll() {
    const container = scrollContainerRef.current;
    if (container === null) return;

    const programmaticTarget = programmaticTargetTopRef.current;
    if (programmaticTarget !== null) {
      if (Math.abs(container.scrollTop - programmaticTarget) <= PROGRAMMATIC_SCROLL_TOLERANCE_PX) {
        clearProgrammaticScroll();
      } else {
        scheduleProgrammaticIdleClear();
      }
      return;
    }

    const step = measureStep();
    if (step <= 0 || slides.length <= 1) return;

    const closest = closestSlideForScrollTop(container.scrollTop, step, slides.length);
    if (closest !== viewingSlide) {
      lastUserReportedSlideRef.current = closest;
      onViewingSlideChange(closest);
    }
  }

  // ユーザーがホイールやタッチで操作を始めたら、進行中のプログラムスクロール監視を即解除してネイティブ慣性に任せる
  function handleUserScrollStart() {
    if (programmaticTargetTopRef.current !== null) {
      clearProgrammaticScroll();
    }
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!onCursorPositionChange) return;
    const slideRect = slideRefs.current.get(viewingSlide)?.getBoundingClientRect();
    if (!slideRect || slideRect.width === 0 || slideRect.height === 0) return;
    const point = { x: event.clientX, y: event.clientY };
    onCursorPositionChange(isInSlide(point, slideRect) ? toSlideRatio(point, slideRect) : null);
  }

  function handleBackdropClick(event: React.MouseEvent<HTMLButtonElement>) {
    const activeSlideElement = slideRefs.current.get(viewingSlide);
    if (activeSlideElement === undefined) return;
    onBackgroundPress(
      { x: event.clientX, y: event.clientY },
      activeSlideElement.getBoundingClientRect(),
      viewingSlide,
    );
  }

  const stageVariables = {
    containerType: "size",
    "--comment-slide-height": `min(562.5px, calc((100cqw - 48px) * 9 / 16), max(120px, calc(100cqh - ${reservedVertical}px)))`,
    "--comment-slide-width": "calc(var(--comment-slide-height) * 16 / 9)",
  } as CSSProperties;

  return (
    <div
      onPointerMove={onCursorPositionChange ? handlePointerMove : undefined}
      onPointerLeave={onCursorPositionChange ? () => onCursorPositionChange(null) : undefined}
      className="relative h-full w-full overflow-hidden bg-dark-bg"
      style={stageVariables}
      data-viewing-slide={viewingSlide}
      data-presenter-slide={presenterSlide ?? undefined}
    >
      {/* ネイティブ慣性スクロール＋停止時に中央付近で自然に整列する縦並びスライド列 */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        onWheel={handleUserScrollStart}
        onTouchStart={handleUserScrollStart}
        className="relative h-full w-full snap-y snap-proximity [scrollbar-width:none] overflow-y-auto overscroll-y-contain [&::-webkit-scrollbar]:hidden"
      >
        <div
          className="relative flex min-h-full flex-col items-center gap-12 px-6"
          style={{
            paddingTop: "calc((100cqh - var(--comment-slide-height)) / 2)",
            paddingBottom: "calc((100cqh - var(--comment-slide-height)) / 2)",
          }}
        >
          {/* 画面の背景とスライドの押した位置を受ける。スライドの中の「！」と入力の枠はこの上に重ねる */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="スライド"
            onClick={handleBackdropClick}
            className="absolute inset-0 cursor-default"
          />

          {slides.map((slide) => {
            const isViewing = slide.slideNumber === viewingSlide;
            const isPresenterCurrent =
              presenterSlide !== null && slide.slideNumber === presenterSlide;
            const fadeBackground =
              slide.slideNumber < viewingSlide
                ? ABOVE_SLIDE_FADE
                : slide.slideNumber > viewingSlide
                  ? BELOW_SLIDE_FADE
                  : undefined;

            return (
              <div
                key={slide.slideNumber}
                ref={(node) => {
                  if (node === null) {
                    slideRefs.current.delete(slide.slideNumber);
                  } else {
                    slideRefs.current.set(slide.slideNumber, node);
                  }
                }}
                data-slide-number={slide.slideNumber}
                data-current-slide={isPresenterCurrent ? "true" : undefined}
                className="pointer-events-none relative aspect-video shrink-0 snap-center"
                style={{ width: "var(--comment-slide-width)" }}
              >
                {/* 発表者がいま出しているスライドの赤枠と左上ラベル */}
                {isPresenterCurrent && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1 z-10 border-4 border-primary"
                    />
                    <div className="pointer-events-none absolute bottom-[calc(100%+3px)] -left-1 z-10 rounded-t-[7px] bg-primary px-2 pt-[3px] pb-1 text-[11px] leading-none font-bold whitespace-nowrap text-white">
                      現在のスライド
                    </div>
                  </>
                )}

                <img
                  src={slide.imageUrl}
                  alt={`${slide.slideNumber} 枚目のスライド`}
                  draggable={false}
                  className="size-full object-cover select-none"
                />

                {/* スライド上の「！」（見ているスライドの点だけ操作できる） */}
                <div className={isViewing ? undefined : "pointer-events-none"}>
                  {exclamations
                    .filter((exclamation) => exclamation.slideNumber === slide.slideNumber)
                    .filter(hasPosition)
                    .map((exclamation) => (
                      <SlideExclamation
                        key={exclamation.id}
                        exclamation={exclamation}
                        bubbleVisible={
                          isViewing &&
                          (bubbles.hoveredId === exclamation.id ||
                            bubbles.pinnedId === exclamation.id)
                        }
                        onHoverChange={(hovered) => bubbles.setHovered(exclamation.id, hovered)}
                        onPress={() => onExclamationPress(exclamation.id)}
                      />
                    ))}
                </div>

                {/* 前後ののぞいているスライドを背景色へ溶かす暗グラデーション（赤枠より下に置く） */}
                {fadeBackground !== undefined && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                    style={{ backgroundImage: fadeBackground }}
                  />
                )}

                {isViewing && (
                  <>
                    {renderSlideOverlay?.(slide.slideNumber)}
                    {children}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* スクロール中も画面上端が硬く切れないようにする薄い上端フェード */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10 bg-linear-to-b from-dark-bg to-dark-bg/0"
      />

      {/* 種類のバーと「最新のスライドに戻る」ボタン。見ているスライドの少し下に固定配置する */}
      <div
        className="pointer-events-none absolute inset-x-6 z-20 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4"
        style={{
          top: `calc((100cqh + var(--comment-slide-height)) / 2 + ${footerGap}px)`,
        }}
      >
        <div aria-hidden="true" />
        <div className="pointer-events-auto">{footer}</div>
        <div className="pointer-events-auto justify-self-start">{footerAction}</div>
      </div>
    </div>
  );
}
