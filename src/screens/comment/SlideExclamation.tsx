import type { Exclamation, ExclamationPosition } from "@shared/exclamation";
import { getExclamationKind } from "@shared/exclamation-kinds";
import { AnchoredBubble } from "./AnchoredBubble";
import { isHighlighted } from "./positioned-bubble-state";
import type { ExclamationBubbles } from "./useExclamationBubbles";

type SlideExclamationProps = {
  exclamation: Exclamation & { position: ExclamationPosition };
  bubbles: ExclamationBubbles;
  animating: boolean;
  onPressReaction: (point: { x: number; y: number }) => void;
};

export function SlideExclamation({
  exclamation,
  bubbles,
  animating,
  onPressReaction,
}: SlideExclamationProps) {
  const { id, position, kind, text } = exclamation;
  const { name, color } = getExclamationKind(kind);
  const hasText = Boolean(text?.trim());
  const highlighted =
    bubbles.state.viewingSlide === exclamation.slideNumber && isHighlighted(bubbles.state, id);
  const justPlaced = bubbles.state.autoShown.has(id);
  const hover = () => bubbles.setDotHovered(id, true, hasText);

  return (
    <>
      <button
        type="button"
        aria-label={name}
        data-highlighted={highlighted || undefined}
        onPointerEnter={hover}
        onPointerMove={hover}
        onPointerLeave={() => bubbles.setDotHovered(id, false, hasText)}
        onClick={(event) => {
          if (hasText) {
            event.stopPropagation();
            bubbles.pin(id);
            return;
          }
          if (event.detail > 0) return onPressReaction({ x: event.clientX, y: event.clientY });
          const rect = event.currentTarget.getBoundingClientRect();
          onPressReaction({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
        }}
        className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
          highlighted ? "z-10 size-6 ring-[3px] ring-white" : animating ? "z-2 size-4" : "size-4"
        }`}
        style={{
          left: `${position.x * 100}%`,
          top: `${position.y * 100}%`,
          backgroundColor: color,
        }}
      />
      {(justPlaced || highlighted) && text && (
        <AnchoredBubble
          position={position}
          text={text}
          character={justPlaced ? kind : undefined}
          characterAnimated={animating}
        />
      )}
    </>
  );
}
