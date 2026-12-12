import type { Exclamation } from "@shared/exclamation";
import type { ReactNode } from "react";
import { CommentSlideReel, type CommentSlideReelSlide } from "./CommentSlideReel";
import type { ExclamationBubbles } from "./useExclamationBubbles";

type CommentSlideStageProps = {
  slideNumber: number;
  slideImageUrl: string;
  // 発表者が出した分のスライド一覧。省いたときは slideNumber だけを 1 枚並べる
  slides?: readonly CommentSlideReelSlide[];
  // 発表者がいま出しているスライド番号。省いたときは slideNumber と同じ扱いにする
  presenterSlide?: number | null;
  // 各スライド上の「！」
  exclamations: readonly Exclamation[];
  bubbles: ExclamationBubbles;
  // スクロールや ↑ ↓ で見ているスライドが変わったときに呼ぶ
  onViewingSlideChange?: (slideNumber: number) => void;
  // 置いた直後の文章を出している位置。同じ文章が2つ並ばないよう、この位置の点には文章を出さない
  bubbleHiddenAt?: { x: number; y: number } | null;
  // スライドの外を押したときも呼び、point と slide は画面の座標で渡す
  onBackgroundPress: (point: { x: number; y: number }, slide: DOMRect, slideNumber: number) => void;
  onExclamationPress: (id: string) => void;
  // スライド上のカーソル位置（割合）。スライド外に出たときは null
  onCursorPositionChange?: (position: { x: number; y: number } | null) => void;
  // ↑ ↓ キーでのスライド移動を無効にするか
  keyboardNavigationDisabled?: boolean;
  // スライドの下に置く部品（種類のバー）と、その右に置く部品（「最新のスライドに戻る」ボタン）
  footer: ReactNode;
  footerAction?: ReactNode;
  footerGap: number;
  footerHeight: number;
  // スライドの上に重ねる、自分が送った「！」の吹き出しやカーソル追従プレビュー
  children?: ReactNode;
};

// コメント画面の、スライドとスライド上の「！」
export function CommentSlideStage({
  slideNumber,
  slideImageUrl,
  slides,
  presenterSlide,
  exclamations,
  bubbles,
  onViewingSlideChange,
  bubbleHiddenAt = null,
  onBackgroundPress,
  onExclamationPress,
  onCursorPositionChange,
  keyboardNavigationDisabled = false,
  footer,
  footerAction,
  footerGap,
  footerHeight,
  children,
}: CommentSlideStageProps) {
  const reelSlides = slides ?? [{ slideNumber, imageUrl: slideImageUrl }];
  const resolvedPresenterSlide = presenterSlide === undefined ? slideNumber : presenterSlide;

  return (
    <main className="h-full min-w-0 flex-1 overflow-hidden bg-dark-bg">
      <CommentSlideReel
        slides={reelSlides}
        viewingSlide={slideNumber}
        presenterSlide={resolvedPresenterSlide}
        exclamations={exclamations}
        bubbles={bubbles}
        onViewingSlideChange={onViewingSlideChange ?? (() => {})}
        bubbleHiddenAt={bubbleHiddenAt}
        onBackgroundPress={onBackgroundPress}
        onExclamationPress={onExclamationPress}
        onCursorPositionChange={onCursorPositionChange}
        keyboardNavigationDisabled={keyboardNavigationDisabled}
        footer={footer}
        footerAction={footerAction}
        footerGap={footerGap}
        footerHeight={footerHeight}
      >
        {children}
      </CommentSlideReel>
    </main>
  );
}
