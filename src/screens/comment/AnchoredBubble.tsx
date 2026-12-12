import { getExclamationKind, type ExclamationKindId } from "@shared/exclamation-kinds";
import { useLayoutEffect, useRef, useState } from "react";
import {
  ANIMATION_BODY_CENTER_Y,
  ANIMATION_DOT_CENTER,
  ANIMATION_SQUARE_WIDTH,
} from "../../features/exclamation/kind-animations";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { PositionedCommentBubble } from "./PositionedCommentBubble";

const DOT_SIZE = 16;
export const CHARACTER_SIZE = 52;
// 点の中心から、キャラクターの中心までの高さ
export const CHARACTER_CENTER_ABOVE_DOT = 50;
// アニメーションのキャラクターは止まった絵より縦に長いので、中心が高い
const ANIMATED_CHARACTER_CENTER_ABOVE_DOT =
  ((ANIMATION_DOT_CENTER.y - ANIMATION_BODY_CENTER_Y) * CHARACTER_SIZE) / ANIMATION_SQUARE_WIDTH;
// 指す相手の端から、吹き出しの端までの幅
export const BUBBLE_GAP = 10;

type AnchoredBubbleProps = {
  position: { x: number; y: number };
  text: string;
  // 置いた直後は種類を渡す。キャラクターを出して、吹き出しをキャラクターに向ける。渡さないと点に向ける
  character?: ExclamationKindId;
  // 呼び出し側が同じ場所にキャラクターのアニメーションを出しているときは、止まった絵を描かない
  characterAnimated?: boolean;
};

// 位置つきのコメントの文章を、position の点に合わせてスライドの上に出す。
// 右に出すとスライドからはみ出すときは、左に出す
export function AnchoredBubble({
  position,
  text,
  character,
  characterAnimated = false,
}: AnchoredBubbleProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<"right" | "left">("right");
  const targetSize = character === undefined ? DOT_SIZE : CHARACTER_SIZE;
  const targetCenterY =
    character === undefined
      ? 0
      : characterAnimated
        ? -ANIMATED_CHARACTER_CENTER_ABOVE_DOT
        : -CHARACTER_CENTER_ABOVE_DOT;
  const offset = targetSize / 2 + BUBBLE_GAP;

  useLayoutEffect(() => {
    const anchor = anchorRef.current!;
    const bubble = bubbleRef.current!;
    const update = () => {
      const slide = anchor.offsetParent;
      if (slide === null) return;
      const rightEdge = anchor.getBoundingClientRect().left + offset + bubble.offsetWidth;
      setSide(rightEdge > slide.getBoundingClientRect().right ? "left" : "right");
    };
    update();
    // 吹き出しの幅は右でも左でも変わらないので、向きを変えても測り直しは続かない
    const observer = new ResizeObserver(update);
    observer.observe(bubble);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [position.x, offset]);

  return (
    <div
      ref={anchorRef}
      className="pointer-events-none absolute z-10 size-0"
      style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
    >
      {character !== undefined && (
        <>
          <span
            aria-hidden="true"
            className="absolute -translate-1/2 rounded-full"
            style={{
              width: DOT_SIZE,
              height: DOT_SIZE,
              backgroundColor: getExclamationKind(character).color,
            }}
          />
          {!characterAnimated && (
            <img
              src={EXCLAMATION_KIND_ICONS[character]}
              alt=""
              className="absolute max-w-none -translate-1/2"
              style={{ width: CHARACTER_SIZE, height: CHARACTER_SIZE, top: targetCenterY }}
            />
          )}
        </>
      )}
      <div
        ref={bubbleRef}
        className="absolute w-max -translate-y-1/2"
        style={{ top: targetCenterY, ...(side === "right" ? { left: offset } : { right: offset }) }}
      >
        <PositionedCommentBubble side={side} text={text} />
      </div>
    </div>
  );
}
