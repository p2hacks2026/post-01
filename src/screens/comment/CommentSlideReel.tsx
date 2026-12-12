import { hasPosition, type Exclamation, type ExclamationPosition } from "@shared/exclamation";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import {
  ANIMATION_DOT_CENTER,
  ANIMATION_SQUARE_WIDTH,
  EXCLAMATION_KIND_ANIMATIONS,
} from "../../features/exclamation/kind-animations";
import { HeldKindAnimation } from "../../features/exclamation/HeldKindAnimation";
import { KindAnimation } from "../../features/exclamation/KindAnimation";
import { CHARACTER_SIZE } from "./AnchoredBubble";
import { isPositionedComment } from "./positioned-bubble-state";
import type { SlideAnimation } from "./slide-animation-state";
import { isInSlide, toSlideRatio } from "./position";
import { useSlideReelScroll } from "./useSlideReelScroll";
import { SlideExclamation } from "./SlideExclamation";
import type { ExclamationBubbles } from "./useExclamationBubbles";

const BOTTOM_BREATHING_SPACE = 20;

// ビューポート上下端の固定フェード。中央のスライド本体（赤枠・左上ラベル含む）は完全に不透明（1.0）とし、
// 上下にのぞく前後スライドだけを画面端に向かって継ぎ目なくなめらかに背景色へ溶かす。
const REEL_EDGE_MASK = [
  "linear-gradient(to bottom,",
  "transparent 0px,",
  "black max(0px, calc(var(--comment-slide-top) - 24px)),",
  "black min(100%, calc(var(--comment-slide-bottom) + 8px)),",
  "transparent 100%)",
].join(" ");

// JSON に描かれた点の中心を、置かれた位置に合わせる。四角の幅は、吹き出しが指すキャラクターの幅と同じにする
function characterStyle({ kind, position }: SlideAnimation) {
  const scale = CHARACTER_SIZE / ANIMATION_SQUARE_WIDTH;
  const { w, h } = EXCLAMATION_KIND_ANIMATIONS[kind];
  return {
    position: "absolute",
    left: `calc(${position.x * 100}% - ${ANIMATION_DOT_CENTER.x * scale}px)`,
    top: `calc(${position.y * 100}% - ${ANIMATION_DOT_CENTER.y * scale}px)`,
    width: w * scale,
    height: h * scale,
    // ほかの「！」の点より上に出す。自分の点は SlideExclamation がさらに上に出す
    zIndex: 1,
  } as const;
}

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
  // 閲覧中のスライドに届いたアニメーション
  animations: readonly SlideAnimation[];
  // 置いた直後の文章を出している位置。同じ文章が2つ並ばないよう、この位置の点には文章を出さない
  bubbleHiddenAt?: { x: number; y: number } | null;
  // スクロールや ↑ ↓ で見ているスライドが切り替わったときに呼ぶ
  onViewingSlideChange: (slideNumber: number) => void;
  // スライドまたは背景を押したときに呼ぶ。point と slide は画面の座標で渡す
  onBackgroundPress: (point: { x: number; y: number }, slide: DOMRect) => void;
  // 見ているスライド上のカーソル位置（割合）。スライド外に出たときは null
  onCursorPositionChange?: (position: { x: number; y: number } | null) => void;
  // スライドの下に置く部品（種類のバー）と、その右に置く部品（「最新のスライドに戻る」ボタン）
  footer: ReactNode;
  footerAction?: ReactNode;
  footerGap: number;
  footerHeight: number;
  children?: ReactNode;
};

export function CommentSlideReel({
  slides,
  viewingSlide,
  presenterSlide,
  exclamations,
  bubbles,
  animations,
  bubbleHiddenAt = null,
  onViewingSlideChange,
  onBackgroundPress,
  onCursorPositionChange,
  footer,
  footerAction,
  footerGap,
  footerHeight,
  children,
}: CommentSlideReelProps) {
  const { containerRef, slideElement, startScroll, handleScroll, finishScroll } =
    useSlideReelScroll(viewingSlide, slides.length, onViewingSlideChange);
  const dotsBySlide = useMemo(() => {
    const bySlide = new Map<number, (Exclamation & { position: ExclamationPosition })[]>();
    for (const item of exclamations) {
      if (!hasPosition(item)) continue;
      const group = bySlide.get(item.slideNumber);
      if (group) group.push(item);
      else bySlide.set(item.slideNumber, [item]);
    }
    return bySlide;
  }, [exclamations]);
  const animatingIds = new Set(animations.map((animation) => animation.id));
  const reservedVertical = 2 * (footerGap + footerHeight + BOTTOM_BREATHING_SPACE);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!onCursorPositionChange) return;
    const slideRect = slideElement(viewingSlide)?.getBoundingClientRect();
    if (!slideRect || slideRect.width === 0 || slideRect.height === 0) return;
    const point = { x: event.clientX, y: event.clientY };
    onCursorPositionChange(isInSlide(point, slideRect) ? toSlideRatio(point, slideRect) : null);
  }

  function pressSlide(point: { x: number; y: number }) {
    const activeSlideElement = slideElement(viewingSlide);
    if (!activeSlideElement) return;
    onBackgroundPress(point, activeSlideElement.getBoundingClientRect());
  }

  const stageVariables = {
    containerType: "size",
    "--comment-slide-height": `min(562.5px, calc((100cqw - 48px) * 9 / 16), max(120px, calc(100cqh - ${reservedVertical}px)))`,
    "--comment-slide-width": "calc(var(--comment-slide-height) * 16 / 9)",
    "--comment-slide-top": "calc((100cqh - var(--comment-slide-height)) / 2)",
    "--comment-slide-bottom": "calc((100cqh + var(--comment-slide-height)) / 2)",
  } as CSSProperties;

  return (
    <main
      onPointerMove={onCursorPositionChange ? handlePointerMove : undefined}
      onPointerLeave={onCursorPositionChange ? () => onCursorPositionChange(null) : undefined}
      className="relative h-full min-w-0 flex-1 overflow-hidden bg-dark-bg"
      style={stageVariables}
      data-viewing-slide={viewingSlide}
      data-presenter-slide={presenterSlide ?? undefined}
    >
      {/* ネイティブ慣性スクロール＋停止時に中央付近で自然に整列する縦並びスライド列 */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        onWheel={(event) => {
          if (event.deltaY && !event.ctrlKey) startScroll(event.deltaY);
        }}
        onTouchStart={() => startScroll(0)}
        onScrollEnd={finishScroll}
        style={{ maskImage: REEL_EDGE_MASK, WebkitMaskImage: REEL_EDGE_MASK }}
        className="relative h-full w-full [scrollbar-width:none] overflow-y-auto overscroll-y-contain [&::-webkit-scrollbar]:hidden"
      >
        <div
          className="relative flex min-h-full flex-col items-center gap-12 overflow-clip px-6"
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
            onClick={(event) => pressSlide({ x: event.clientX, y: event.clientY })}
            className="absolute inset-0 cursor-default"
          />

          {slides.map((slide) => {
            const isViewing = slide.slideNumber === viewingSlide;
            const isPresenterCurrent =
              presenterSlide !== null && slide.slideNumber === presenterSlide;

            return (
              <div
                key={slide.slideNumber}
                data-slide-number={slide.slideNumber}
                data-current-slide={isPresenterCurrent ? "true" : undefined}
                data-onboarding={isViewing ? "slide" : undefined}
                className="pointer-events-none relative shrink-0"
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

                {isViewing &&
                  animations.map((animation) =>
                    animation.holdMs === undefined ? (
                      <KindAnimation
                        key={animation.id}
                        kind={animation.kind}
                        style={characterStyle(animation)}
                      />
                    ) : (
                      <HeldKindAnimation
                        key={animation.id}
                        kind={animation.kind}
                        holdMs={animation.holdMs}
                        style={characterStyle(animation)}
                      />
                    ),
                  )}
                {/* スライド上の「！」（見ているスライドの点だけ操作できる） */}
                <div inert={!isViewing}>
                  {dotsBySlide.get(slide.slideNumber)?.map((exclamation) => (
                    <SlideExclamation
                      key={exclamation.id}
                      exclamation={exclamation}
                      bubbleVisible={
                        isViewing &&
                        bubbles.isBubbleVisible(exclamation.id) &&
                        !(
                          bubbleHiddenAt !== null &&
                          bubbleHiddenAt.x === exclamation.position.x &&
                          bubbleHiddenAt.y === exclamation.position.y
                        )
                      }
                      showCharacter={isViewing && bubbles.isAutoShown(exclamation.id)}
                      animating={isViewing && animatingIds.has(exclamation.id)}
                      highlighted={isViewing && bubbles.isDotHighlighted(exclamation.id)}
                      onHoverChange={(hovered) =>
                        bubbles.setDotHovered(
                          exclamation.id,
                          hovered,
                          isPositionedComment(exclamation),
                        )
                      }
                      onPress={pressSlide}
                    />
                  ))}
                </div>

                {isViewing && children}
              </div>
            );
          })}
        </div>
      </div>

      {/* 種類のバーと「最新のスライドに戻る」ボタン。見ているスライドの少し下に固定配置する */}
      <div
        className="pointer-events-none absolute left-1/2 z-20 grid w-(--comment-slide-width) -translate-x-1/2 grid-cols-[minmax(0,1fr)_auto_minmax(max-content,1fr)] items-center"
        style={{
          top: `calc(var(--comment-slide-bottom) + ${footerGap}px)`,
        }}
      >
        <div aria-hidden="true" />
        <div className="pointer-events-auto">{footer}</div>
        {footerAction && (
          <div className="pointer-events-auto justify-self-end pr-3 pl-2">{footerAction}</div>
        )}
      </div>
    </main>
  );
}
