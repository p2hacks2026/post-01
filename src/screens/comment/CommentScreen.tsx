import type { Exclamation, NewExclamation } from "@shared/exclamation";
import {
  EXCLAMATION_KINDS,
  getExclamationKind,
  type ExclamationKindId,
} from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { useEffect, useState } from "react";
import { CommentInput } from "../../components/CommentInput";
import { SlideSwitcher } from "../../components/SlideSwitcher";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import type { SlideDirection } from "../../features/display-window/slide-keys";
import { useSlideKeys } from "../../features/display-window/useSlideKeys";
import { Anchored } from "./Anchored";
import { AnchoredBubble } from "./AnchoredBubble";
import { CommentSlideStage } from "./CommentSlideStage";
import { KindBar } from "./KindBar";
import { isInSlide, toSlideRatio } from "./position";
import { useExclamationBubbles } from "./useExclamationBubbles";

const OWN_BUBBLE_MILLISECONDS = 3000;
// スライドの下の部品と、スライドとの間の高さ
const KIND_BAR_GAP = 55;
const KIND_BAR_HEIGHT = 78;
const SLIDE_SWITCHER_GAP = 34;
const SLIDE_SWITCHER_HEIGHT = 32;

type Position = { x: number; y: number };
type OwnBubble = { position: Position; kind: ExclamationKindId; text: string };

type PresentingCommentProps = {
  slideNumber: number;
  slideImageUrl: string;
  // slideNumber 以外のスライドの「！」は出さない
  exclamations: Exclamation[];
  // 解決すると送信に成功したものとして入力の枠を閉じ、拒否すると枠に失敗を出す
  onSubmit: (exclamation: Omit<NewExclamation, "username">) => Promise<void>;
  // 入力の枠が出ている間は、呼び出し側がスライドを切り替えないようにする。
  // 枠が出たまま CommentScreen を外したときは false を呼ばないので、外した側が閉じたものとして扱う
  onInputOpenChange: (open: boolean) => void;
};

type ReadOnlyCommentProps = {
  slideNumber: number;
  // 切り替えられる中で最も後ろのスライドの番号
  lastSlideNumber: number;
  slideImageUrl: string;
  // 最後のスライドでは null
  nextSlideImageUrl: string | null;
  // slideNumber 以外のスライドの「！」は出さない
  exclamations: Exclamation[];
  onSwitchSlide: (direction: SlideDirection) => void;
};

// 発表中は「！」を置く表示、発表が終了したあとは見返すだけの閲覧専用の表示にする
type CommentScreenProps =
  | ({ view: "presenting" } & PresentingCommentProps)
  | ({ view: "read-only" } & ReadOnlyCommentProps);

export function CommentScreen(props: CommentScreenProps) {
  return props.view === "presenting" ? (
    <PresentingComment {...props} />
  ) : (
    <ReadOnlyComment {...props} />
  );
}

function PresentingComment({
  slideNumber,
  slideImageUrl,
  exclamations,
  onSubmit,
  onInputOpenChange,
}: PresentingCommentProps) {
  const [selectedKindId, setSelectedKindId] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);
  const [draft, setDraft] = useState<{ position: Position; text: string } | null>(null);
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
    } else {
      bubbles.pin(id);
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
    setOwnBubble({ position: draft.position, kind: selectedKindId, text: draft.text });
    closeDraft();
  }

  return (
    <CommentSlideStage
      slideNumber={slideNumber}
      slideImageUrl={slideImageUrl}
      nextSlideImageUrl={null}
      exclamations={exclamations}
      bubbles={bubbles}
      onBackgroundPress={handleBackgroundPress}
      onExclamationPress={pressExclamation}
      showCurrentSlideMarker
      footer={
        <KindBar selectedId={selectedKindId} onSelect={setSelectedKindId} disabled={sending} />
      }
      footerGap={KIND_BAR_GAP}
      footerHeight={KIND_BAR_HEIGHT}
    >
      {ownBubble !== null && ownBubble.text.trim() !== "" && <AnchoredBubble {...ownBubble} />}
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

function ReadOnlyComment({
  slideNumber,
  lastSlideNumber,
  slideImageUrl,
  nextSlideImageUrl,
  exclamations,
  onSwitchSlide,
}: ReadOnlyCommentProps) {
  const bubbles = useExclamationBubbles(slideNumber);
  useSlideKeys({ keys: "comment", onSwitchSlide, paused: false });

  return (
    <CommentSlideStage
      slideNumber={slideNumber}
      slideImageUrl={slideImageUrl}
      nextSlideImageUrl={nextSlideImageUrl}
      exclamations={exclamations}
      bubbles={bubbles}
      onBackgroundPress={bubbles.unpin}
      onExclamationPress={bubbles.pin}
      showCurrentSlideMarker={false}
      footer={
        <SlideSwitcher
          slideNumber={slideNumber}
          lastSlideNumber={lastSlideNumber}
          onPrevious={() => onSwitchSlide("previous")}
          onNext={() => onSwitchSlide("next")}
        />
      }
      footerGap={SLIDE_SWITCHER_GAP}
      footerHeight={SLIDE_SWITCHER_HEIGHT}
    />
  );
}
