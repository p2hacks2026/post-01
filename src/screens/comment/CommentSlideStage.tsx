import { hasPosition, type Exclamation } from "@shared/exclamation";
import { useRef, type ReactNode } from "react";
import {
  ANIMATION_DOT_CENTER,
  ANIMATION_SQUARE_WIDTH,
  EXCLAMATION_KIND_ANIMATIONS,
} from "../../features/exclamation/kind-animations";
import { HeldKindAnimation } from "../../features/exclamation/HeldKindAnimation";
import { KindAnimation } from "../../features/exclamation/KindAnimation";
import { CHARACTER_SIZE } from "./AnchoredBubble";
import { isInSlide, toSlideRatio } from "./position";
import { isPositionedComment } from "./positioned-bubble-state";
import type { SlideAnimation } from "./slide-animation-state";
import { SlideExclamation } from "./SlideExclamation";
import type { ExclamationBubbles } from "./useExclamationBubbles";

// 種類のバーの下に、画面の端まで最低限あける高さ
const BOTTOM_MARGIN = 24;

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

type CommentSlideStageProps = {
  slideNumber: number;
  slideImageUrl: string;
  // slideNumber 以外のスライドの「！」は出さない
  exclamations: readonly Exclamation[];
  bubbles: ExclamationBubbles;
  // 置かれた直後のアニメーション。slideNumber のものだけを渡す
  animations: readonly SlideAnimation[];
  // 置いた直後の文章を出している位置。同じ文章が2つ並ばないよう、この位置の点には文章を出さない
  bubbleHiddenAt?: { x: number; y: number } | null;
  // スライドの外を押したときも呼び、point と slide は画面の座標で渡す
  onBackgroundPress: (point: { x: number; y: number }, slide: DOMRect) => void;
  // スライド上のカーソル位置（割合）。スライド外に出たときは null
  onCursorPositionChange?: (position: { x: number; y: number } | null) => void;
  // スライドの下に置く部品と、スライドとの間の高さ
  footer: ReactNode;
  footerGap: number;
  footerHeight: number;
  // スライドの上に重ねるカーソル追従プレビューなど
  children?: ReactNode;
};

// コメント画面の、スライドとスライド上の「！」
export function CommentSlideStage({
  slideNumber,
  slideImageUrl,
  exclamations,
  bubbles,
  animations,
  bubbleHiddenAt = null,
  onBackgroundPress,
  onCursorPositionChange,
  footer,
  footerGap,
  footerHeight,
  children,
}: CommentSlideStageProps) {
  const slideRef = useRef<HTMLDivElement>(null);
  // スライドを上下中央に置くため、下の部品と同じ高さを上にもあける
  const footerSpace = footerGap + footerHeight;
  const animatingIds = new Set(animations.map((animation) => animation.id));

  return (
    <main
      onPointerMove={
        onCursorPositionChange
          ? (event) => {
              const slide = slideRef.current?.getBoundingClientRect();
              if (!slide || slide.width === 0 || slide.height === 0) return;
              const point = { x: event.clientX, y: event.clientY };
              onCursorPositionChange(isInSlide(point, slide) ? toSlideRatio(point, slide) : null);
            }
          : undefined
      }
      onPointerLeave={onCursorPositionChange ? () => onCursorPositionChange(null) : undefined}
      className="relative flex min-w-0 flex-1 flex-col items-center justify-center overflow-hidden px-6"
      style={{ paddingTop: footerSpace }}
    >
      {/* 画面の背景とスライドの押した位置を受ける。スライドの中の「！」とプレビューは、この上に重ねる */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="スライド"
        onClick={(event) =>
          onBackgroundPress(
            { x: event.clientX, y: event.clientY },
            slideRef.current!.getBoundingClientRect(),
          )
        }
        className="absolute inset-0 cursor-default"
      />
      {/* 低い画面でも下の部品まで収まるよう、高さからも幅の上限を決める */}
      <div
        ref={slideRef}
        className="pointer-events-none relative aspect-video w-full"
        style={{
          maxWidth: `calc((100dvh - ${2 * (footerSpace + BOTTOM_MARGIN)}px) * 16 / 9)`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full left-0 mb-12 h-[562px] w-full bg-linear-to-b from-dark-peek/0 from-[80.769%] to-dark-peek"
        />
        {/* 現在のスライドを示す印。動きは付けない */}
        <div
          aria-hidden="true"
          className="absolute top-1/2 -left-[18px] h-18 w-1.5 -translate-y-1/2 rounded-[3px] bg-primary"
        />
        <img
          src={slideImageUrl}
          alt={`${slideNumber} 枚目のスライド`}
          draggable={false}
          className="size-full object-cover select-none"
        />
        {animations.map((animation) =>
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
        {exclamations
          .filter((exclamation) => exclamation.slideNumber === slideNumber)
          .filter(hasPosition)
          .map((exclamation) => {
            const hasComment = isPositionedComment(exclamation);
            const hidden =
              bubbleHiddenAt !== null &&
              bubbleHiddenAt.x === exclamation.position.x &&
              bubbleHiddenAt.y === exclamation.position.y;
            return (
              <SlideExclamation
                key={exclamation.id}
                exclamation={exclamation}
                bubbleVisible={bubbles.isBubbleVisible(exclamation.id) && !hidden}
                showCharacter={bubbles.isAutoShown(exclamation.id)}
                animating={animatingIds.has(exclamation.id)}
                highlighted={bubbles.isDotHighlighted(exclamation.id)}
                onHoverChange={(hovered) =>
                  bubbles.setDotHovered(exclamation.id, hovered, hasComment)
                }
                onPress={(point) =>
                  onBackgroundPress(point, slideRef.current!.getBoundingClientRect())
                }
              />
            );
          })}
        {children}
      </div>
      <div className="relative" style={{ marginTop: footerGap }}>
        {footer}
      </div>
    </main>
  );
}
