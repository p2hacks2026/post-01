import { hasPosition, type Exclamation } from "@shared/exclamation";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  SLIDE_GAP,
  closestSlideForScrollTop,
  directionalSnapSlide,
  scrollTopForSlide,
  slideScrollKeyDelta,
  type ScrollDirection,
} from "./slide-reel-scroll";
import { SlideExclamation } from "./SlideExclamation";
import type { ExclamationBubbles } from "./useExclamationBubbles";

// スライドの下端と種類のバーの間の余白（Figma 1366:6731 / 1366:7219: 744 - 731.5 = 12.5px）
const DEFAULT_FOOTER_GAP = 12;
const DEFAULT_FOOTER_HEIGHT = 78;
// 画面下端に最低限残す余白
const BOTTOM_BREATHING_SPACE = 20;
// スクロールが止まったと判断するまでの待ち時間
const SCROLL_SETTLE_MS = 95;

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

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

// 発表者が出した分のスライドを縦に並べ、前後のスライドをのぞかせながらスクロールと ↑ ↓ で行き来できるリール
export function CommentSlideReel({
  slides,
  viewingSlide,
  presenterSlide,
  exclamations,
  bubbles,
  onViewingSlideChange,
  onBackgroundPress,
  onExclamationPress,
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
  const animationFrameRef = useRef<number | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isProgrammaticScrollRef = useRef(false);
  const isUserScrollingRef = useRef(false);
  const lastScrollTopRef = useRef(0);
  const lastDirectionRef = useRef<ScrollDirection>(0);
  const scrollStartSlideRef = useRef(viewingSlide);
  const hasMountedRef = useRef(false);
  const latestRef = useRef({ slideCount: slides.length, viewingSlide, onViewingSlideChange });

  useLayoutEffect(() => {
    latestRef.current = { slideCount: slides.length, viewingSlide, onViewingSlideChange };
  });

  const reservedVertical = 2 * (footerGap + footerHeight + BOTTOM_BREATHING_SPACE);

  const measureStep = () => {
    const firstSlide = slides[0];
    if (firstSlide === undefined) return 0;
    const element = slideRefs.current.get(firstSlide.slideNumber);
    if (element === undefined || element.offsetHeight <= 0) return 0;
    return element.offsetHeight + SLIDE_GAP;
  };

  const cancelSnapAnimation = () => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    isProgrammaticScrollRef.current = false;
  };

  const clearSettleTimer = () => {
    if (settleTimerRef.current !== null) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  };

  const jumpScrollTop = (targetTop: number) => {
    const container = scrollContainerRef.current;
    if (container === null) return;
    cancelSnapAnimation();
    isProgrammaticScrollRef.current = true;
    container.scrollTop = targetTop;
    lastScrollTopRef.current = targetTop;
    isProgrammaticScrollRef.current = false;
  };

  const animateScrollTo = (targetTop: number) => {
    const container = scrollContainerRef.current;
    if (container === null) return;
    cancelSnapAnimation();
    clearSettleTimer();

    const startTop = container.scrollTop;
    const distance = targetTop - startTop;
    if (Math.abs(distance) < 1) {
      jumpScrollTop(targetTop);
      return;
    }

    const duration = Math.min(280, Math.max(140, Math.abs(distance) * 0.25));
    const startTime = performance.now();
    isProgrammaticScrollRef.current = true;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const nextTop = startTop + distance * easeOutCubic(progress);
      container.scrollTop = nextTop;
      lastScrollTopRef.current = nextTop;
      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(tick);
      } else {
        animationFrameRef.current = null;
        container.scrollTop = targetTop;
        lastScrollTopRef.current = targetTop;
        isProgrammaticScrollRef.current = false;
      }
    };

    animationFrameRef.current = requestAnimationFrame(tick);
  };

  const syncScrollToViewingSlide = useEffectEvent((animate: boolean) => {
    const step = measureStep();
    if (step <= 0) return;
    const targetTop = scrollTopForSlide(viewingSlide, step);
    if (animate) {
      animateScrollTo(targetTop);
    } else {
      jumpScrollTop(targetTop);
    }
  });

  // 初期描画時は即座に合わせ、外部からのスライド変更（自動追従・戻るボタン・↑ ↓）はなめらかに移動する
  useLayoutEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      syncScrollToViewingSlide(false);
      return;
    }
    if (isUserScrollingRef.current) return;
    syncScrollToViewingSlide(true);
  }, [viewingSlide, slides.length]);

  // 画面リサイズ時に見ているスライドが中央からずれないよう即座に追従させる
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (isUserScrollingRef.current) return;
      syncScrollToViewingSlide(false);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // アンマウント時のタイマーとアニメーションの後片付け
  useEffect(
    () => () => {
      cancelSnapAnimation();
      clearSettleTimer();
    },
    [],
  );

  // ↑ ↓ キーで前後のスライドへ移動する
  const handleWindowKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (keyboardNavigationDisabled || slides.length <= 1) return;
    const delta = slideScrollKeyDelta(event);
    if (delta === 0) return;
    event.preventDefault();
    const nextSlide = Math.min(slides.length, Math.max(1, viewingSlide + delta));
    if (nextSlide === viewingSlide) return;
    isUserScrollingRef.current = false;
    onViewingSlideChange(nextSlide);
  });

  useEffect(() => {
    window.addEventListener("keydown", handleWindowKeyDown);
    return () => window.removeEventListener("keydown", handleWindowKeyDown);
  }, []);

  function settleUserScroll() {
    const container = scrollContainerRef.current;
    if (container === null) return;
    const {
      slideCount,
      viewingSlide: currentViewing,
      onViewingSlideChange: notifyChange,
    } = latestRef.current;
    const step = measureStep();
    if (step <= 0 || slideCount <= 1) {
      isUserScrollingRef.current = false;
      return;
    }
    const targetSlide = directionalSnapSlide({
      scrollTop: container.scrollTop,
      step,
      slideCount,
      direction: lastDirectionRef.current,
      startSlide: scrollStartSlideRef.current,
    });
    isUserScrollingRef.current = false;
    lastDirectionRef.current = 0;
    if (targetSlide !== currentViewing) {
      notifyChange(targetSlide);
    }
    animateScrollTo(scrollTopForSlide(targetSlide, step));
  }

  function handleScroll() {
    if (isProgrammaticScrollRef.current) return;
    const container = scrollContainerRef.current;
    if (container === null) return;
    const step = measureStep();
    if (step <= 0 || slides.length <= 1) return;

    const currentTop = container.scrollTop;
    if (!isUserScrollingRef.current) {
      isUserScrollingRef.current = true;
      scrollStartSlideRef.current = viewingSlide;
      lastDirectionRef.current = 0;
    }

    const delta = currentTop - lastScrollTopRef.current;
    if (Math.abs(delta) >= 1) {
      lastDirectionRef.current = delta > 0 ? 1 : -1;
    }
    lastScrollTopRef.current = currentTop;

    const closest = closestSlideForScrollTop(currentTop, step, slides.length);
    if (closest !== viewingSlide) {
      onViewingSlideChange(closest);
    }

    clearSettleTimer();
    settleTimerRef.current = setTimeout(settleUserScroll, SCROLL_SETTLE_MS);
  }

  function handleUserScrollInterrupt() {
    if (isProgrammaticScrollRef.current) {
      cancelSnapAnimation();
    }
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
      className="relative h-full w-full overflow-hidden bg-dark-bg"
      style={stageVariables}
      data-viewing-slide={viewingSlide}
      data-presenter-slide={presenterSlide ?? undefined}
    >
      {/* スクロール可能なスライドの縦列（スクロールバーは隠し、見ているスライドを上下中央に合わせる） */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        onWheel={handleUserScrollInterrupt}
        onTouchStart={handleUserScrollInterrupt}
        className="relative h-full w-full [scrollbar-width:none] overflow-y-auto overscroll-y-contain [&::-webkit-scrollbar]:hidden"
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
                className="pointer-events-none relative aspect-video shrink-0"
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
        <div className="pointer-events-auto drop-shadow-[0_8px_8px_rgba(0,0,0,0.36)]">{footer}</div>
        <div className="pointer-events-auto justify-self-start">{footerAction}</div>
      </div>
    </div>
  );
}
