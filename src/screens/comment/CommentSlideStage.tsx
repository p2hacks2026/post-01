import { hasPosition, type Exclamation } from "@shared/exclamation";
import { useRef, type ReactNode } from "react";
import { isPositionedComment } from "./positioned-bubble-state";
import type { ExclamationBubbles } from "./useExclamationBubbles";
import { SlideExclamation } from "./SlideExclamation";

// main の上と下の余白（pt-[117px] と pb-24）
const VERTICAL_PADDING = 117 + 96;

type CommentSlideStageProps = {
  slideNumber: number;
  slideImageUrl: string;
  // slideNumber 以外のスライドの「！」は出さない
  exclamations: Exclamation[];
  bubbles: ExclamationBubbles;
  // スライドの外を押したときも呼び、point と slide は画面の座標で渡す
  onBackgroundPress: (point: { x: number; y: number }, slide: DOMRect) => void;
  // スライドの下に置く部品と、スライドとの間の高さ
  footer: ReactNode;
  footerGap: number;
  footerHeight: number;
  // スライドの上に重ねる、自分が送った「！」の吹き出しや入力の枠
  children?: ReactNode;
};

// コメント画面の、スライドとスライド上の「！」
export function CommentSlideStage({
  slideNumber,
  slideImageUrl,
  exclamations,
  bubbles,
  onBackgroundPress,
  footer,
  footerGap,
  footerHeight,
  children,
}: CommentSlideStageProps) {
  const slideRef = useRef<HTMLDivElement>(null);
  const reservedHeight = VERTICAL_PADDING + footerGap + footerHeight;

  return (
    <main className="relative flex min-h-dvh flex-col items-center overflow-hidden bg-dark-bg px-12 pt-[117px] pb-24">
      {/* 画面の背景とスライドの押した位置を受ける。スライドの中の「！」と入力の枠は、この上に重ねる */}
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
        style={{ maxWidth: `min(1000px, calc((100dvh - ${reservedHeight}px) * 16 / 9))` }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full left-0 mb-20 h-[562px] w-full bg-linear-to-b from-dark-peek/0 from-[80.769%] to-dark-peek"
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
        {exclamations
          .filter((exclamation) => exclamation.slideNumber === slideNumber)
          .filter(hasPosition)
          .map((exclamation) => {
            const hasComment = isPositionedComment(exclamation);
            return (
              <SlideExclamation
                key={exclamation.id}
                exclamation={exclamation}
                bubbleVisible={bubbles.isBubbleVisible(exclamation.id)}
                highlighted={bubbles.isDotHighlighted(exclamation.id)}
                onHoverChange={(hovered) => {
                  if (hasComment) bubbles.setDotHovered(exclamation.id, hovered);
                }}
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
