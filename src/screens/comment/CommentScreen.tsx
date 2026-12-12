import type { Exclamation, NewExclamation } from "@shared/exclamation";
import {
  EXCLAMATION_KINDS,
  getExclamationKind,
  type ExclamationKindId,
} from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { useState } from "react";
import { CommentInput } from "../../components/CommentInput";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { Anchored } from "./Anchored";
import { CommentSlideStage } from "./CommentSlideStage";
import { KindBar } from "./KindBar";
import { isInSlide, toSlideRatio } from "./position";
import { isPositionedComment, type PositionedBubbleOptions } from "./positioned-bubble-state";
import {
  type ArrivedExclamation,
  type ExclamationBubbles,
  useExclamationBubbles,
} from "./useExclamationBubbles";

// 種類のバーの高さと、スライドとの間の高さ
const KIND_BAR_GAP = 55;
const KIND_BAR_HEIGHT = 78;

type Position = { x: number; y: number };

type CommentScreenProps = {
  slideNumber: number;
  slideImageUrl: string;
  // slideNumber 以外のスライドの「！」は出さない
  exclamations: Exclamation[];
  // WebSocket 等で新しく届いた「！」（今見ているスライドの位置つきコメントだけ3秒自動表示する）
  arrivedExclamations?: readonly ArrivedExclamation[];
  // コメント欄パネルと相互強調状態を共有するときに外から渡す
  bubbles?: ExclamationBubbles;
  bubbleOptions?: PositionedBubbleOptions;
  // 解決すると送信に成功したものとして入力の枠を閉じ、拒否すると枠に失敗を出す
  onSubmit: (exclamation: Omit<NewExclamation, "username">) => Promise<void>;
  // 入力の枠が出ている間は、呼び出し側がスライドを切り替えないようにする。
  // 枠が出たまま CommentScreen を外したときは false を呼ばないので、外した側が閉じたものとして扱う
  onInputOpenChange: (open: boolean) => void;
};

export function CommentScreen({
  slideNumber,
  slideImageUrl,
  exclamations,
  arrivedExclamations,
  bubbles: externalBubbles,
  bubbleOptions,
  onSubmit,
  onInputOpenChange,
}: CommentScreenProps) {
  const [selectedKindId, setSelectedKindId] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);
  const [draft, setDraft] = useState<{ position: Position; text: string } | null>(null);
  const [submission, setSubmission] = useState<"idle" | "sending" | "failed">("idle");
  const internalBubbles = useExclamationBubbles(
    slideNumber,
    externalBubbles === undefined ? { ...bubbleOptions, arrivedExclamations } : undefined,
  );
  const bubbles = externalBubbles ?? internalBubbles;
  const sending = submission === "sending";
  const selectedKind = getExclamationKind(selectedKindId);

  function openDraft(position: Position) {
    setDraft({ position, text: "" });
    onInputOpenChange(true);
  }

  function closeDraft() {
    setDraft(null);
    setSubmission("idle");
    onInputOpenChange(false);
  }

  function handleBackgroundPress(point: Position, slide: DOMRect) {
    if (sending) return;
    if (bubbles.pinnedId !== null) return bubbles.unpin();
    if (draft !== null) return closeDraft();
    if (isInSlide(point, slide)) openDraft(toSlideRatio(point, slide));
  }

  function pressExclamation(id: string) {
    if (sending) return;
    if (draft !== null) {
      closeDraft();
      return;
    }
    const target = exclamations.find((item) => item.id === id);
    if (target !== undefined && isPositionedComment(target)) {
      bubbles.pin(id);
    } else if (bubbles.pinnedId !== null) {
      bubbles.unpin();
    }
  }

  async function submit() {
    if (draft === null) return;
    setSubmission("sending");
    try {
      await onSubmit({
        slideNumber,
        position: draft.position,
        kind: selectedKindId,
        ...(draft.text === "" ? {} : { text: draft.text }),
      });
    } catch {
      setSubmission("failed");
      return;
    }
    closeDraft();
  }

  return (
    <CommentSlideStage
      slideNumber={slideNumber}
      slideImageUrl={slideImageUrl}
      exclamations={exclamations}
      bubbles={bubbles}
      onBackgroundPress={handleBackgroundPress}
      onExclamationPress={pressExclamation}
      footer={
        <KindBar selectedId={selectedKindId} onSelect={setSelectedKindId} disabled={sending} />
      }
      footerGap={KIND_BAR_GAP}
      footerHeight={KIND_BAR_HEIGHT}
    >
      {draft !== null && (
        <Anchored position={draft.position} className="pointer-events-auto z-20">
          {(side) => (
            <CommentInput
              side={side}
              iconSrc={EXCLAMATION_KIND_ICONS[selectedKindId]}
              color={selectedKind.color}
              value={draft.text}
              maxLength={EXCLAMATION_TEXT_MAX_LENGTH}
              onChange={(text) => setDraft({ ...draft, text })}
              onSubmit={submit}
              sending={sending}
              failed={submission === "failed"}
            />
          )}
        </Anchored>
      )}
    </CommentSlideStage>
  );
}
