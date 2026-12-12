import { blankToNull } from "@shared/exclamation";
import { getExclamationKind, type ExclamationKindId } from "@shared/exclamation-kinds";
import { useLayoutEffect, useRef, useState } from "react";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { BUBBLE_GAP, CHARACTER_CENTER_ABOVE_DOT, CHARACTER_SIZE } from "./AnchoredBubble";
import { PositionedCommentBubble } from "./PositionedCommentBubble";

// 点の中心から吹き出しの端までの水平距離
const TEXT_OFFSET_X = CHARACTER_SIZE / 2 + BUBBLE_GAP;

type CursorDraftPreviewProps = {
  position: { x: number; y: number };
  kindId: ExclamationKindId;
  // 空や空白だけのときはキャラクター＋点のゴーストだけを出す
  text?: string;
};

// スライド上のカーソルに追従して半透明のキャラクター・点（と、入力欄に文字があるときは文章）を出す（Figma 1366:6973）。
// Firefox / Zen Browser で box-shadow の 1px 残像線が出ないよう、left/top は 0 固定で translate3d + will-change: transform を使う
export function CursorDraftPreview({ position, kindId, text = "" }: CursorDraftPreviewProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<"right" | "left">("right");
  const kind = getExclamationKind(kindId);
  const hasText = blankToNull(text) !== null;

  useLayoutEffect(() => {
    if (!hasText) return;
    const wrapper = wrapperRef.current;
    const textElement = textRef.current;
    if (wrapper === null || textElement === null) return;
    const slideWidth = wrapper.clientWidth;
    if (slideWidth === 0) return;
    const dotX = position.x * slideWidth;
    setSide(dotX + TEXT_OFFSET_X + textElement.offsetWidth > slideWidth ? "left" : "right");
  }, [hasText, position.x, text]);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-20 size-full select-none"
      style={{
        left: 0,
        top: 0,
        transform: `translate3d(${position.x * 100}%, ${position.y * 100}%, 0)`,
        willChange: "transform",
      }}
    >
      {/* 置く前の見本は、キャラクターも点も文章も同じ濃さで透かす */}
      <div className="relative size-0 opacity-55">
        <img
          src={EXCLAMATION_KIND_ICONS[kindId]}
          alt=""
          draggable={false}
          className="absolute left-0 max-w-none -translate-1/2"
          style={{
            width: CHARACTER_SIZE,
            height: CHARACTER_SIZE,
            top: -CHARACTER_CENTER_ABOVE_DOT,
          }}
        />
        <span
          className="absolute top-0 left-0 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ backgroundColor: kind.color }}
        />
        {hasText && (
          <div
            ref={textRef}
            className="absolute w-max -translate-y-1/2"
            style={{
              top: -CHARACTER_CENTER_ABOVE_DOT,
              ...(side === "right" ? { left: TEXT_OFFSET_X } : { right: TEXT_OFFSET_X }),
            }}
          >
            <PositionedCommentBubble side={side} text={text} />
          </div>
        )}
      </div>
    </div>
  );
}
