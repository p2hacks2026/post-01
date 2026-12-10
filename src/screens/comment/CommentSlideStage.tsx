import type { Exclamation } from "@shared/exclamation";
import { useRef, type ReactNode } from "react";
import type { ExclamationBubbles } from "./useExclamationBubbles";
import { SlideExclamation } from "./SlideExclamation";

// main の上と下の余白（pt-[117px] と pb-24）
const VERTICAL_PADDING = 117 + 96;

type CommentSlideStageProps = {
  slideNumber: number;
  slideImageUrl: string;
  // スライドの下に少し見せる次のスライド。発表中は、発表者がまだ出していないスライドを出さないので null
  nextSlideImageUrl: string | null;
  // slideNumber 以外のスライドの「！」は出さない
  exclamations: Exclamation[];
  bubbles: ExclamationBubbles;
  // スライドの外を押したときも呼び、point と slide は画面の座標で渡す
  onBackgroundPress: (point: { x: number; y: number }, slide: DOMRect) => void;
  onExclamationPress: (id: string) => void;
  showCurrentSlideMarker: boolean;
  // スライドの下に置く部品と、スライドとの間の高さ
  footer: ReactNode;
  footerGap: number;
  footerHeight: number;
  // スライドの上に重ねる、自分が送った「！」の吹き出しや入力の枠
  children?: ReactNode;
};

// コメント画面の発表中と閲覧専用で共通の、スライドとスライド上の「！」
export function CommentSlideStage({
  slideNumber,
  slideImageUrl,
  nextSlideImageUrl,
  exclamations,
  bubbles,
  onBackgroundPress,
  onExclamationPress,
  showCurrentSlideMarker,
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
        {nextSlideImageUrl !== null && (
          <img
            src={nextSlideImageUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute top-full left-0 mt-[100px] aspect-video w-full object-cover select-none"
          />
        )}
        {showCurrentSlideMarker && (
          // 現在のスライドを示す印。動きは付けない
          <div
            aria-hidden="true"
            className="absolute top-1/2 -left-[18px] h-18 w-1.5 -translate-y-1/2 rounded-[3px] bg-primary"
          />
        )}
        <img
          src={slideImageUrl}
          alt={`${slideNumber} 枚目のスライド`}
          draggable={false}
          className="size-full object-cover select-none"
        />
        {exclamations
          .filter((exclamation) => exclamation.slideNumber === slideNumber)
          .map((exclamation) => (
            <SlideExclamation
              key={exclamation.id}
              exclamation={exclamation}
              bubbleVisible={
                bubbles.hoveredId === exclamation.id || bubbles.pinnedId === exclamation.id
              }
              onHoverChange={(hovered) => bubbles.setHovered(exclamation.id, hovered)}
              onPress={() => onExclamationPress(exclamation.id)}
            />
          ))}
        {children}
      </div>
      <div className="relative" style={{ marginTop: footerGap }}>
        {footer}
      </div>
    </main>
  );
}
