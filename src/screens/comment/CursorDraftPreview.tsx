import { blankToNull } from "@shared/exclamation";
import { getExclamationKind, type ExclamationKindId } from "@shared/exclamation-kinds";
import { useLayoutEffect, useRef, useState } from "react";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";

// 点の中心からテキスト枠の端までの水平距離（Figma 1366:6973: 543 - 524 = 19px）
const TEXT_OFFSET_X = 19;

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
  const textRef = useRef<HTMLParagraphElement>(null);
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
      <div className="relative size-0">
        {/* 52px のキャラクターの下端から 15px 下に 16px の点の上端が来る（点の中心から -75px） */}
        <img
          src={EXCLAMATION_KIND_ICONS[kindId]}
          alt=""
          draggable={false}
          className="absolute -top-[75px] left-0 size-[52px] max-w-none -translate-x-1/2 opacity-50"
        />
        <span
          className="absolute top-0 left-0 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50"
          style={{ backgroundColor: kind.color }}
        />
        {hasText && (
          <p
            ref={textRef}
            className={`absolute -top-[23px] w-max max-w-80 rounded-[4px] bg-dark-surface px-3.5 py-2 text-base leading-normal wrap-anywhere text-dark-text opacity-60 shadow-[0_6px_16px_0_rgb(0_0_0/0.35)] ${
              side === "right" ? "left-[19px]" : "right-[19px]"
            }`}
          >
            {text}
          </p>
        )}
      </div>
    </div>
  );
}
