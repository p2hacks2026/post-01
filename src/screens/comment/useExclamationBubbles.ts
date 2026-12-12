import { useState } from "react";

export type ExclamationBubbles = {
  hoveredId: string | null;
  pinnedId: string | null;
  setHovered: (id: string, hovered: boolean) => void;
  pin: (id: string) => void;
  unpin: () => void;
};

export function nextHoveredExclamationId(
  currentId: string | null,
  targetId: string,
  hovered: boolean,
): string | null {
  return hovered ? targetId : currentId === targetId ? null : currentId;
}

// スライドが切り替わると、カーソルを載せて出した吹き出しも、押して出した吹き出しも消す
export function useExclamationBubbles(slideNumber: number): ExclamationBubbles {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [previousSlideNumber, setPreviousSlideNumber] = useState(slideNumber);

  if (previousSlideNumber !== slideNumber) {
    setPreviousSlideNumber(slideNumber);
    setHoveredId(null);
    setPinnedId(null);
  }

  return {
    hoveredId,
    pinnedId,
    setHovered: (id, hovered) =>
      setHoveredId((current) => nextHoveredExclamationId(current, id, hovered)),
    pin: setPinnedId,
    unpin: () => setPinnedId(null),
  };
}
