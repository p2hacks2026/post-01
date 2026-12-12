import { getExclamationKind, type ExclamationKindId } from "@shared/exclamation-kinds";
import { CommentBubble } from "../../components/CommentBubble";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { Anchored } from "./Anchored";

type AnchoredBubbleProps = {
  position: { x: number; y: number };
  kind: ExclamationKindId;
  text: string;
  markerHidden: boolean;
};

export function AnchoredBubble({ position, kind, text, markerHidden }: AnchoredBubbleProps) {
  return (
    <Anchored position={position} className="pointer-events-none z-10">
      {(side) => (
        <CommentBubble
          side={side}
          iconSrc={EXCLAMATION_KIND_ICONS[kind]}
          color={getExclamationKind(kind).color}
          text={text}
          markerHidden={markerHidden}
        />
      )}
    </Anchored>
  );
}
