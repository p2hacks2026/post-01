import type { Exclamation, NewExclamation } from "@shared/exclamation";
import {
  EXCLAMATION_KINDS,
  getExclamationKind,
  type ExclamationKindId,
} from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { useEffect, useState } from "react";
import { CommentInput } from "../../components/CommentInput";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { Anchored } from "./Anchored";
import { AnchoredBubble } from "./AnchoredBubble";
import type { CommentSlideReelSlide } from "./CommentSlideReel";
import { CommentSlideStage } from "./CommentSlideStage";
import { KindBar } from "./KindBar";
import { isInSlide, toSlideRatio } from "./position";
import { ReturnToLatestButton } from "./ReturnToLatestButton";
import { useExclamationBubbles } from "./useExclamationBubbles";

const OWN_BUBBLE_MILLISECONDS = 3000;
// 種類のバーの高さと、スライドとの間の高さ（Figma 1366:6731 / 1366:7219）
const KIND_BAR_GAP = 12;
const KIND_BAR_HEIGHT = 78;

type Position = { x: number; y: number };
type Draft = { slideNumber: number; position: Position; text: string };
type OwnBubble = { position: Position; kind: ExclamationKindId; text: string };

type CommentScreenProps = {
  // いま見ているスライド番号（1 始まり）
  slideNumber: number;
  slideImageUrl: string;
  // 発表者が出した分のスライド一覧（縦に並べてさかのぼれる）
  slides?: readonly CommentSlideReelSlide[];
  // 発表者がいま出しているスライド番号（赤枠と「現在のスライド」ラベル、戻るボタンの表示に使う）
  presenterSlide?: number | null;
  // 自動追従していない間に発表者がスライドを切り替えたか
  hasSlideUpdate?: boolean;
  // 各スライド上の「！」
  exclamations: readonly Exclamation[];
  // 解決すると送信に成功したものとして入力の枠を閉じ、拒否すると枠に失敗を出す
  onSubmit: (exclamation: Omit<NewExclamation, "username">) => Promise<void>;
  // 入力の枠が出ている間（#321 結合後は入力欄に文字がある間）は、呼び出し側が自動でついていかないようにする。
  // 枠が出たまま CommentScreen を外したときは false を呼ばないので、外した側が閉じたものとして扱う
  onInputOpenChange: (open: boolean) => void;
  // スクロールや ↑ ↓ で見ているスライドが変わったときに呼ぶ
  onViewingSlideChange?: (slideNumber: number) => void;
  // 「最新のスライドに戻る」を押したときに呼ぶ
  onReturnToLatest?: () => void;
};

export function CommentScreen({
  slideNumber,
  slideImageUrl,
  slides,
  presenterSlide,
  hasSlideUpdate = false,
  exclamations,
  onSubmit,
  onInputOpenChange,
  onViewingSlideChange,
  onReturnToLatest,
}: CommentScreenProps) {
  const [selectedKindId, setSelectedKindId] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [ownBubble, setOwnBubble] = useState<OwnBubble | null>(null);
  const [submission, setSubmission] = useState<"idle" | "sending" | "failed">("idle");
  const [previousSlideNumber, setPreviousSlideNumber] = useState(slideNumber);
  const bubbles = useExclamationBubbles(slideNumber);
  const sending = submission === "sending";
  const selectedKind = getExclamationKind(selectedKindId);

  useEffect(() => {
    if (ownBubble === null) return;
    const timer = setTimeout(() => setOwnBubble(null), OWN_BUBBLE_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [ownBubble]);

  if (previousSlideNumber !== slideNumber) {
    setPreviousSlideNumber(slideNumber);
    setOwnBubble(null);
  }

  function openDraft(targetSlideNumber: number, position: Position) {
    setDraft({ slideNumber: targetSlideNumber, position, text: "" });
    onInputOpenChange(true);
  }

  function closeDraft() {
    setDraft(null);
    setSubmission("idle");
    onInputOpenChange(false);
  }

  function handleBackgroundPress(point: Position, slide: DOMRect, targetSlideNumber: number) {
    if (sending) return;
    if (bubbles.pinnedId !== null) return bubbles.unpin();
    if (draft !== null) return closeDraft();
    if (isInSlide(point, slide)) openDraft(targetSlideNumber, toSlideRatio(point, slide));
  }

  function pressExclamation(id: string) {
    if (sending) return;
    if (draft !== null) {
      closeDraft();
    } else {
      bubbles.pin(id);
    }
  }

  async function submit() {
    if (draft === null) return;
    setSubmission("sending");
    try {
      await onSubmit({
        slideNumber: draft.slideNumber,
        position: draft.position,
        kind: selectedKindId,
        ...(draft.text === "" ? {} : { text: draft.text }),
      });
    } catch {
      setSubmission("failed");
      return;
    }
    setOwnBubble({ position: draft.position, kind: selectedKindId, text: draft.text });
    closeDraft();
  }

  const showReturnToLatest =
    presenterSlide !== undefined &&
    presenterSlide !== null &&
    slideNumber !== presenterSlide &&
    onReturnToLatest !== undefined;

  return (
    <CommentSlideStage
      slideNumber={slideNumber}
      slideImageUrl={slideImageUrl}
      slides={slides}
      presenterSlide={presenterSlide}
      exclamations={exclamations}
      bubbles={bubbles}
      onViewingSlideChange={onViewingSlideChange}
      onBackgroundPress={handleBackgroundPress}
      onExclamationPress={pressExclamation}
      keyboardNavigationDisabled={sending || draft !== null}
      footer={
        <KindBar selectedId={selectedKindId} onSelect={setSelectedKindId} disabled={sending} />
      }
      footerAction={
        showReturnToLatest ? (
          <ReturnToLatestButton hasUpdate={hasSlideUpdate} onClick={onReturnToLatest} />
        ) : undefined
      }
      footerGap={KIND_BAR_GAP}
      footerHeight={KIND_BAR_HEIGHT}
    >
      {ownBubble !== null && ownBubble.text.trim() !== "" && <AnchoredBubble {...ownBubble} />}
      {draft !== null && draft.slideNumber === slideNumber && (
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
