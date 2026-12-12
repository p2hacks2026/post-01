import type { Exclamation, ExclamationPosition } from "@shared/exclamation";
import { getExclamationKind } from "@shared/exclamation-kinds";
import { AnchoredBubble } from "./AnchoredBubble";

type SlideExclamationProps = {
  exclamation: Pick<Exclamation, "kind" | "text"> & { position: ExclamationPosition };
  bubbleVisible: boolean;
  onHoverChange: (hovered: boolean) => void;
  onPress: () => void;
};

export function SlideExclamation({
  exclamation: { position, kind, text },
  bubbleVisible,
  onHoverChange,
  onPress,
}: SlideExclamationProps) {
  const { name, color } = getExclamationKind(kind);

  return (
    <>
      <button
        type="button"
        aria-label={name}
        onPointerEnter={() => onHoverChange(true)}
        onPointerLeave={() => onHoverChange(false)}
        onClick={onPress}
        className="pointer-events-auto absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: `${position.x * 100}%`,
          top: `${position.y * 100}%`,
          backgroundColor: color,
        }}
      />
      {bubbleVisible && text && <AnchoredBubble position={position} kind={kind} text={text} />}
    </>
  );
}
