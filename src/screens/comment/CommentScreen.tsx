import type { Exclamation, NewExclamation } from "@shared/exclamation";
import {
  EXCLAMATION_KINDS,
  getExclamationKind,
  type ExclamationKindId,
} from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { CommentInput } from "../../components/CommentInput";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { Anchored } from "./Anchored";
import { AnchoredBubble } from "./AnchoredBubble";
import { KindBar } from "./KindBar";
import { isInSlide, toSlideRatio } from "./position";
import { SlideExclamation } from "./SlideExclamation";

const OWN_BUBBLE_MILLISECONDS = 3000;

type Position = { x: number; y: number };
type OwnBubble = { position: Position; kind: ExclamationKindId; text: string };

type CommentScreenProps = {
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

export function CommentScreen({
  slideNumber,
  slideImageUrl,
  exclamations,
  onSubmit,
  onInputOpenChange,
}: CommentScreenProps) {
  const [selectedKindId, setSelectedKindId] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);
  const [draft, setDraft] = useState<{ position: Position; text: string } | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [ownBubble, setOwnBubble] = useState<OwnBubble | null>(null);
  const [submission, setSubmission] = useState<"idle" | "sending" | "failed">("idle");
  const [previousSlideNumber, setPreviousSlideNumber] = useState(slideNumber);
  const slideRef = useRef<HTMLDivElement>(null);
  const sending = submission === "sending";
  const selectedKind = getExclamationKind(selectedKindId);

  useEffect(() => {
    if (ownBubble === null) return;
    const timer = setTimeout(() => setOwnBubble(null), OWN_BUBBLE_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [ownBubble]);

  if (previousSlideNumber !== slideNumber) {
    setPreviousSlideNumber(slideNumber);
    setHoveredId(null);
    setPinnedId(null);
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

  function handleBackgroundClick(event: MouseEvent) {
    if (sending) return;
    if (pinnedId !== null) return setPinnedId(null);
    if (draft !== null) return closeDraft();
    const point = { x: event.clientX, y: event.clientY };
    const slide = slideRef.current!.getBoundingClientRect();
    if (isInSlide(point, slide)) openDraft(toSlideRatio(point, slide));
  }

  function pressExclamation(id: string) {
    if (sending) return;
    if (draft !== null) {
      closeDraft();
    } else {
      setPinnedId(id);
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
    <main className="relative flex min-h-dvh flex-col items-center overflow-hidden bg-dark-bg px-12 pt-[117px] pb-24">
      {/* 画面の背景とスライドの押した位置を受ける。スライドの中の「！」と入力の枠は、この上に重ねる */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="スライド"
        onClick={handleBackgroundClick}
        className="absolute inset-0 cursor-default"
      />
      {/* 低い画面でも種類のバーまで収まるよう、高さからも幅の上限を決める。346px は上下の余白（117px と 96px）、バーとの間（55px）、KindBar の高さ（78px）の合計 */}
      <div
        ref={slideRef}
        className="pointer-events-none relative aspect-video w-full max-w-[min(1000px,calc((100dvh-346px)*16/9))]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full left-0 mb-20 h-[562px] w-full bg-linear-to-b from-dark-peek/0 from-[80.769%] to-dark-peek"
        />
        {/* 現在のスライドを示す印。動きは付けない */}
        <div
          aria-hidden="true"
          className="absolute top-1/2 -left-[18px] h-18 w-1.5 -translate-y-1/2 rounded-[3px] bg-primary"
        />
        <img
          src={slideImageUrl}
          alt={`${slideNumber} 枚目のスライド`}
          draggable={false}
          className="size-full object-cover select-none"
        />
        {exclamations
          .filter((exclamation) => exclamation.slideNumber === slideNumber)
          .map((exclamation) => (
            <SlideExclamation
              key={exclamation.id}
              exclamation={exclamation}
              bubbleVisible={hoveredId === exclamation.id || pinnedId === exclamation.id}
              onHoverChange={(hovered) =>
                setHoveredId((current) =>
                  hovered ? exclamation.id : current === exclamation.id ? null : current,
                )
              }
              onPress={() => pressExclamation(exclamation.id)}
            />
          ))}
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
      </div>
      <div className="relative mt-[55px]">
        <KindBar selectedId={selectedKindId} onSelect={setSelectedKindId} disabled={sending} />
      </div>
    </main>
  );
}
