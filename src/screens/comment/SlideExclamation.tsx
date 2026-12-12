import type { Exclamation, ExclamationPosition } from "@shared/exclamation";
import { getExclamationKind } from "@shared/exclamation-kinds";
import { AnchoredBubble } from "./AnchoredBubble";

type SlideExclamationProps = {
  exclamation: Pick<Exclamation, "kind" | "text"> & { position: ExclamationPosition };
  bubbleVisible: boolean;
  // 置かれた直後のアニメーションを出している。JSON にも点が描いてあるので、点をキャラクターより上に出して隠す
  animating: boolean;
  // 置かれた直後のキャラクターを、点の上に止めて出している
  characterShown: boolean;
  highlighted?: boolean;
  onHoverChange: (hovered: boolean) => void;
  // 点の上を押してもスライド上のクリックとして扱う（吹き出し固定は行わない）
  onPress?: (point: { x: number; y: number }) => void;
};

export function SlideExclamation({
  exclamation: { position, kind, text },
  bubbleVisible,
  animating,
  characterShown,
  highlighted = false,
  onHoverChange,
  onPress,
}: SlideExclamationProps) {
  const { name, color } = getExclamationKind(kind);

  return (
    <>
      <button
        type="button"
        aria-label={name}
        data-highlighted={highlighted ? "true" : undefined}
        onPointerEnter={() => onHoverChange(true)}
        onPointerLeave={() => onHoverChange(false)}
        onClick={onPress ? (event) => onPress({ x: event.clientX, y: event.clientY }) : undefined}
        className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
          highlighted ? "z-10 size-6 ring-[3px] ring-white" : animating ? "z-2 size-4" : "size-4"
        }`}
        style={{
          left: `${position.x * 100}%`,
          top: `${position.y * 100}%`,
          backgroundColor: color,
        }}
      />
      {bubbleVisible && text !== null && text.trim() !== "" && (
        <AnchoredBubble position={position} kind={kind} text={text} markerHidden={characterShown} />
      )}
    </>
  );
}
