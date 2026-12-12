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
  closestSlideToCenter,
  scrollTopForSlide,
  slideScrollKeyDelta,
  targetScrollTopForCenter,
} from "./slide-reel-scroll";
import { SlideExclamation } from "./SlideExclamation";
import type { ExclamationBubbles } from "./useExclamationBubbles";

// スライドの下端と種類のバーの間の余白（Figma 1366:6731 / 1366:7219: 744 - 731.5 = 12.5px）
const DEFAULT_FOOTER_GAP = 12;
const DEFAULT_FOOTER_HEIGHT = 78;
// 画面下端に最低限残す余白
const BOTTOM_BREATHING_SPACE = 20;
// プログラムによるスムーズスクロールの到達判定と停滞フォールバック
const PROGRAMMATIC_SCROLL_TOLERANCE_PX = 2;
const PROGRAMMATIC_SCROLL_START_STALL_MS = 160;
const PROGRAMMATIC_SCROLL_MOVE_STALL_MS = 180;
const PROGRAMMATIC_SCROLL_MAX_DURATION_MS = 1500;

type ProgrammaticScrollState = {
  targetSlide: number;
  targetTop: number;
  initialScrollTop: number;
  lastScrollTop: number;
  startedAt: number;
  lastMovedAt: number;
};

// ビューポート上下端の固定フェード。中央のスライド本体（赤枠・左上ラベル含む）は完全に不透明（1.0）とし、
// 上下にのぞく前後スライドだけを画面端に向かって継ぎ目なくなめらかに背景色へ溶かす。
const REEL_EDGE_MASK = [
  "linear-gradient(to bottom,",
  "transparent 0px,",
  "black max(0px, calc(var(--comment-slide-top) - 24px)),",
  "black min(100%, calc(var(--comment-slide-bottom) + 8px)),",
  "transparent 100%)",
].join(" ");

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
  // 置いた直後の文章を出している位置。同じ文章が2つ並ばないよう、この位置の点には文章を出さない
  bubbleHiddenAt?: { x: number; y: number } | null;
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
  bubbleHiddenAt = null,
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
  const programmaticScrollRef = useRef<ProgrammaticScrollState | null>(null);
  const programmaticRafRef = useRef<number | null>(null);
  // バックグラウンドタブ中に外部変更があった場合、タブへ戻ったタイミングで確実に位置を合わせる
  const pendingHiddenAlignSlideRef = useRef<number | null>(null);
  // ユーザー自身のスクロールで通知したスライド番号（親からの反映で再スクロールしないために保持）
  const lastUserReportedSlideRef = useRef<number | null>(null);
  const previousViewingSlideRef = useRef<number | null>(null);
  const hasInitialAlignedRef = useRef(false);

  const reservedVertical = 2 * (footerGap + footerHeight + BOTTOM_BREATHING_SPACE);

  const computeTargetTop = (container: HTMLDivElement, targetSlide: number): number | null => {
    const slideElement = slideRefs.current.get(targetSlide);
    if (slideElement === undefined) return null;

    const containerRect = container.getBoundingClientRect();
    const slideRect = slideElement.getBoundingClientRect();
    if (slideRect.height > 0 && container.clientHeight > 0) {
      return targetScrollTopForCenter({
        containerScrollTop: container.scrollTop,
        containerTop: containerRect.top,
        containerHeight: container.clientHeight,
        containerScrollHeight: container.scrollHeight,
        slideTop: slideRect.top,
        slideHeight: slideRect.height,
      });
    }

    const firstSlide = slides[0];
    if (firstSlide === undefined) return null;
    const firstElement = slideRefs.current.get(firstSlide.slideNumber);
    if (firstElement === undefined || firstElement.offsetHeight <= 0) return null;
    return scrollTopForSlide(targetSlide, firstElement.offsetHeight + SLIDE_GAP);
  };

  const computeClosestSlide = (container: HTMLDivElement): number | null => {
    const containerRect = container.getBoundingClientRect();
    if (container.clientHeight > 0 && containerRect.height > 0) {
      const slideCenters: { slideNumber: number; centerY: number }[] = [];
      for (const slide of slides) {
        const element = slideRefs.current.get(slide.slideNumber);
        if (element === undefined) continue;
        const rect = element.getBoundingClientRect();
        if (rect.height <= 0) continue;
        slideCenters.push({
          slideNumber: slide.slideNumber,
          centerY: rect.top + rect.height / 2,
        });
      }
      if (slideCenters.length > 0) {
        return closestSlideToCenter(containerRect.top + containerRect.height / 2, slideCenters);
      }
    }

    const firstSlide = slides[0];
    if (firstSlide === undefined) return null;
    const firstElement = slideRefs.current.get(firstSlide.slideNumber);
    if (firstElement === undefined || firstElement.offsetHeight <= 0) return null;
    return closestSlideForScrollTop(
      container.scrollTop,
      firstElement.offsetHeight + SLIDE_GAP,
      slides.length,
    );
  };

  const jumpScrollTop = (container: HTMLDivElement, targetTop: number) => {
    container.style.scrollSnapType = "none";
    container.scrollTop = targetTop;
    container.style.scrollSnapType = "";
  };

  const stopProgrammaticScroll = (restoreSnap = true) => {
    programmaticScrollRef.current = null;
    if (programmaticRafRef.current !== null) {
      cancelAnimationFrame(programmaticRafRef.current);
      programmaticRafRef.current = null;
    }
    if (restoreSnap && scrollContainerRef.current !== null) {
      scrollContainerRef.current.style.scrollSnapType = "";
    }
  };

  const scrollToSlide = useEffectEvent((targetSlide: number, smooth: boolean): boolean => {
    const container = scrollContainerRef.current;
    if (container === null) return false;
    const targetTop = computeTargetTop(container, targetSlide);
    if (targetTop === null) return false;

    const isHidden = typeof document !== "undefined" && document.hidden;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (
      !smooth ||
      isHidden ||
      prefersReducedMotion ||
      Math.abs(container.scrollTop - targetTop) < 1
    ) {
      stopProgrammaticScroll(true);
      pendingHiddenAlignSlideRef.current = isHidden ? targetSlide : null;
      jumpScrollTop(container, targetTop);
      return true;
    }

    pendingHiddenAlignSlideRef.current = null;
    if (typeof container.scrollTo !== "function") {
      stopProgrammaticScroll(true);
      jumpScrollTop(container, targetTop);
      return true;
    }

    // プログラムによるスムーズスクロール中は scroll-snap を一時解除し、途中スナップや巻き戻りを防ぐ
    stopProgrammaticScroll(false);
    container.style.scrollSnapType = "none";
    const now = performance.now();
    const initialScrollTop = container.scrollTop;
    programmaticScrollRef.current = {
      targetSlide,
      targetTop,
      initialScrollTop,
      lastScrollTop: initialScrollTop,
      startedAt: now,
      lastMovedAt: now,
    };
    container.scrollTo({ top: targetTop, behavior: "smooth" });

    const monitor = () => {
      const state = programmaticScrollRef.current;
      const currentContainer = scrollContainerRef.current;
      if (state === null || currentContainer === null) return;

      const latestTargetTop =
        computeTargetTop(currentContainer, state.targetSlide) ?? state.targetTop;
      state.targetTop = latestTargetTop;

      if (typeof document !== "undefined" && document.hidden) {
        pendingHiddenAlignSlideRef.current = state.targetSlide;
        stopProgrammaticScroll(true);
        jumpScrollTop(currentContainer, latestTargetTop);
        return;
      }

      const currentTop = currentContainer.scrollTop;
      if (Math.abs(currentTop - latestTargetTop) <= PROGRAMMATIC_SCROLL_TOLERANCE_PX) {
        stopProgrammaticScroll(true);
        return;
      }

      const tickNow = performance.now();
      if (Math.abs(currentTop - state.lastScrollTop) >= 0.5) {
        state.lastScrollTop = currentTop;
        state.lastMovedAt = tickNow;
      } else {
        const stalledAtStart =
          Math.abs(currentTop - state.initialScrollTop) < 0.5 &&
          tickNow - state.startedAt >= PROGRAMMATIC_SCROLL_START_STALL_MS;
        const stalledMidway = tickNow - state.lastMovedAt >= PROGRAMMATIC_SCROLL_MOVE_STALL_MS;
        if (stalledAtStart || stalledMidway) {
          stopProgrammaticScroll(true);
          jumpScrollTop(currentContainer, latestTargetTop);
          return;
        }
      }

      if (tickNow - state.startedAt >= PROGRAMMATIC_SCROLL_MAX_DURATION_MS) {
        stopProgrammaticScroll(true);
        jumpScrollTop(currentContainer, latestTargetTop);
        return;
      }

      programmaticRafRef.current = requestAnimationFrame(monitor);
    };

    programmaticRafRef.current = requestAnimationFrame(monitor);
    return true;
  });

  // 初期描画時は即座に合わせ、外部からのスライド変更（自動追従・戻るボタン・↑ ↓）はスムーズスクロールで動かす
  useLayoutEffect(() => {
    if (!hasInitialAlignedRef.current) {
      if (slides.length === 0) return;
      if (!scrollToSlide(viewingSlide, false)) return;
      hasInitialAlignedRef.current = true;
      previousViewingSlideRef.current = viewingSlide;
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
  const syncOnResize = useEffectEvent(() => {
    if (programmaticScrollRef.current !== null) return;
    if (scrollToSlide(viewingSlide, false)) {
      hasInitialAlignedRef.current = true;
      previousViewingSlideRef.current = viewingSlide;
    }
  });

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container === null || typeof ResizeObserver === "undefined") return;
    let lastWidth = container.clientWidth;
    let lastHeight = container.clientHeight;
    const observer = new ResizeObserver(() => {
      const nextWidth = container.clientWidth;
      const nextHeight = container.clientHeight;
      if (nextWidth === lastWidth && nextHeight === lastHeight) return;
      lastWidth = nextWidth;
      lastHeight = nextHeight;
      syncOnResize();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // バックグラウンドタブ中のページ送りや途中切替でも、戻った瞬間に最新位置へ揃える
  const handleVisibilityChange = useEffectEvent(() => {
    const container = scrollContainerRef.current;
    if (container === null) return;

    if (document.hidden) {
      const state = programmaticScrollRef.current;
      if (state !== null) {
        const latestTargetTop = computeTargetTop(container, state.targetSlide) ?? state.targetTop;
        pendingHiddenAlignSlideRef.current = state.targetSlide;
        stopProgrammaticScroll(true);
        jumpScrollTop(container, latestTargetTop);
      }
      return;
    }

    const pendingSlide = pendingHiddenAlignSlideRef.current;
    if (pendingSlide === null) return;
    pendingHiddenAlignSlideRef.current = null;
    const targetTop = computeTargetTop(container, pendingSlide);
    if (targetTop !== null) {
      jumpScrollTop(container, targetTop);
    }
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    const listener = () => handleVisibilityChange();
    document.addEventListener("visibilitychange", listener);
    return () => document.removeEventListener("visibilitychange", listener);
  }, []);

  // scrollend 対応環境では、目標位置に到達したときだけ即座にプログラムスクロールを完了扱いにする
  const handleProgrammaticScrollEnd = useEffectEvent(() => {
    const state = programmaticScrollRef.current;
    const container = scrollContainerRef.current;
    if (state === null || container === null) return;
    const latestTargetTop = computeTargetTop(container, state.targetSlide) ?? state.targetTop;
    if (Math.abs(container.scrollTop - latestTargetTop) <= PROGRAMMATIC_SCROLL_TOLERANCE_PX) {
      stopProgrammaticScroll(true);
    }
  });

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container === null) return;
    const listener = () => handleProgrammaticScrollEnd();
    container.addEventListener("scrollend", listener);
    return () => container.removeEventListener("scrollend", listener);
  }, []);

  // アンマウント時のアニメーション監視後片付け
  useEffect(() => () => stopProgrammaticScroll(true), []);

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

    const state = programmaticScrollRef.current;
    if (state !== null) {
      const latestTargetTop = computeTargetTop(container, state.targetSlide) ?? state.targetTop;
      if (Math.abs(container.scrollTop - latestTargetTop) <= PROGRAMMATIC_SCROLL_TOLERANCE_PX) {
        stopProgrammaticScroll(true);
      }
      return;
    }

    if (slides.length <= 1) return;

    const closest = computeClosestSlide(container);
    if (closest !== null && closest !== viewingSlide) {
      lastUserReportedSlideRef.current = closest;
      onViewingSlideChange(closest);
    }
  }

  // ユーザーがホイールやタッチで操作を始めたら、進行中のプログラムスクロール監視を即解除してネイティブ慣性に任せる
  function handleUserScrollStart() {
    pendingHiddenAlignSlideRef.current = null;
    if (programmaticScrollRef.current !== null) {
      stopProgrammaticScroll(true);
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
    "--comment-slide-top": "calc((100cqh - var(--comment-slide-height)) / 2)",
    "--comment-slide-bottom": "calc((100cqh + var(--comment-slide-height)) / 2)",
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
        style={{ maskImage: REEL_EDGE_MASK, WebkitMaskImage: REEL_EDGE_MASK }}
        className="relative h-full w-full snap-y snap-proximity [scrollbar-width:none] overflow-y-auto overscroll-y-contain [&::-webkit-scrollbar]:hidden"
      >
        <div
          className="relative flex min-h-full flex-col items-center gap-12 px-6"
          style={{
            paddingTop: "var(--comment-slide-top)",
            paddingBottom: "var(--comment-slide-top)",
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
                style={{
                  width: "var(--comment-slide-width)",
                  height: "var(--comment-slide-height)",
                }}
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
                            bubbles.pinnedId === exclamation.id) &&
                          !(
                            bubbleHiddenAt !== null &&
                            bubbleHiddenAt.x === exclamation.position.x &&
                            bubbleHiddenAt.y === exclamation.position.y
                          )
                        }
                        onHoverChange={(hovered) => bubbles.setHovered(exclamation.id, hovered)}
                        onPress={() => onExclamationPress(exclamation.id)}
                      />
                    ))}
                </div>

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
