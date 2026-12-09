import { getExclamationKind, type ExclamationKindId } from "@shared/exclamation-kinds";
import { CommentBubble } from "../../components/CommentBubble";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { Anchored } from "./Anchored";

type AnchoredBubbleProps = {
  position: { x: number; y: number };
  kind: ExclamationKindId;
  text: string;
};

export function AnchoredBubble({ position, kind, text }: AnchoredBubbleProps) {
  return (
    <Anchored position={position} className="pointer-events-none z-10">
      {(side) => (
        <CommentBubble
          side={side}
          iconSrc={EXCLAMATION_KIND_ICONS[kind]}
          color={getExclamationKind(kind).color}
          text={text}
        />
      )}
    </Anchored>
  );
}
