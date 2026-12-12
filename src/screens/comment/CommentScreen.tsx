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
import { countsOf, mineOf, type CommentReactions } from "./comment-reactions";
import { CommentPanel } from "./CommentPanel";
import { CommentReactionRow } from "./CommentReactionRow";
import { CommentSlideStage } from "./CommentSlideStage";
import { KindBar } from "./KindBar";
import { isInSlide, toSlideRatio } from "./position";
import type { PositionedBubbleOptions } from "./positioned-bubble-state";
import {
  type ArrivedExclamation,
  type ExclamationBubbles,
  useExclamationBubbles,
} from "./useExclamationBubbles";
import { useSlideAnimations } from "./useSlideAnimations";

// 種類のバーの高さと、スライドとの間の高さ
const KIND_BAR_GAP = 12;
const KIND_BAR_HEIGHT = 78;

type Position = { x: number; y: number };

type CommentScreenProps = {
  slideNumber: number;
  slideImageUrl: string;
  // 発表のすべての「！」。スライドの上には slideNumber のものだけを出す
  exclamations: readonly Exclamation[];
  // WebSocket 等で新しく届いた「！」。今見ているスライドのものにアニメーションを出し、位置つきコメントは文章も3秒自動表示する
  arrivedExclamations?: readonly ArrivedExclamation[];
  // スライド上の点とコメント欄の相互強調状態を外から共有したいときに渡す
  bubbles?: ExclamationBubbles;
  bubbleOptions?: PositionedBubbleOptions;
  reactions: CommentReactions;
  // on が true なら付け、false なら外す
  onReact: (exclamationId: string, kind: ExclamationKindId, on: boolean) => void;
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
  reactions,
  onReact,
  onSubmit,
  onInputOpenChange,
}: CommentScreenProps) {
  const [selectedKindId, setSelectedKindId] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);
  const [draft, setDraft] = useState<{ position: Position; text: string } | null>(null);
  const [submission, setSubmission] = useState<"idle" | "sending" | "failed">("idle");
  // 種類を選ぶ一覧を出しているコメント。出している間はコメント欄を自動で動かさない
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const internalBubbles = useExclamationBubbles(
    slideNumber,
    externalBubbles === undefined ? { ...bubbleOptions, arrivedExclamations } : undefined,
  );
  const bubbles = externalBubbles ?? internalBubbles;
  // 位置つきのコメントは、文章が出ている間キャラクターを止める
  const animations = useSlideAnimations(
    slideNumber,
    arrivedExclamations,
    bubbles.state.autoDurationMs,
  );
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
    if (draft !== null) return closeDraft();
    if (isInSlide(point, slide)) openDraft(toSlideRatio(point, slide));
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
    <div className="flex h-dvh overflow-hidden bg-dark-bg py-6 pr-6">
      <CommentSlideStage
        slideNumber={slideNumber}
        slideImageUrl={slideImageUrl}
        exclamations={exclamations}
        bubbles={bubbles}
        animations={animations}
        onBackgroundPress={handleBackgroundPress}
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
      <CommentPanel
        exclamations={exclamations}
        autoScrollPaused={pickerFor !== null}
        isCommentHighlighted={bubbles.isCommentHighlighted}
        onCommentHoverChange={bubbles.setCommentHovered}
        renderReactions={(id) => (
          <CommentReactionRow
            counts={countsOf(reactions, id)}
            mine={mineOf(reactions, id)}
            pickerOpen={pickerFor === id}
            onPickerOpenChange={(open) =>
              setPickerFor((current) => (open ? id : current === id ? null : current))
            }
            onReact={(kind, on) => onReact(id, kind, on)}
          />
        )}
      />
    </div>
  );
}
