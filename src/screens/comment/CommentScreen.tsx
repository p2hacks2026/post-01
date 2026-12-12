import { blankToNull, type Exclamation, type NewExclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AnchoredBubble } from "./AnchoredBubble";
import { commentKeyAction, kindIdAt, stepKindId, type CommentSlideDirection } from "./comment-keys";
import { CommentInputBar } from "./CommentInputBar";
import { CommentPanel } from "./CommentPanel";
import type { CommentSlideReelSlide } from "./CommentSlideReel";
import { CommentSlideStage } from "./CommentSlideStage";
import { CursorDraftPreview } from "./CursorDraftPreview";
import { KindBar } from "./KindBar";
import { isInSlide, toSlideRatio } from "./position";
import { ReturnToLatestButton } from "./ReturnToLatestButton";
import { useExclamationBubbles } from "./useExclamationBubbles";

const OWN_BUBBLE_MILLISECONDS = 3000;
// 種類のバーの高さと、スライドとの間の高さ
const KIND_BAR_GAP = 12;
const KIND_BAR_HEIGHT = 82;

type Position = { x: number; y: number };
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
  // 発表のすべての「！」。各スライドの上に振り分けて出す
  exclamations: readonly Exclamation[];
  // 解決すると送信に成功したものとして扱い、拒否すると入力欄に失敗を出す
  onSubmit: (exclamation: Omit<NewExclamation, "username">) => Promise<void>;
  // 入力欄に文字がある間は、呼び出し側が自動でスライドについていかないようにする
  onInputOpenChange?: (open: boolean) => void;
  // 自分がコメントを送ったあとに呼ぶ
  onOwnCommentSent?: () => void;
  // スクロールや ↑ / ↓ で見ているスライドが変わったときに呼ぶ
  onViewingSlideChange?: (slideNumber: number) => void;
  // 「最新のスライドに戻る」を押したときに呼ぶ
  onReturnToLatest?: () => void;
  // ↑ / ↓ で前後のスライドへ動く追加コールバック
  onStepSlide?: (direction: CommentSlideDirection) => void;
};

function isFocusableButton(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  const button = target.closest("button");
  return button !== null && button.tabIndex >= 0;
}

export function CommentScreen({
  slideNumber,
  slideImageUrl,
  slides,
  presenterSlide,
  hasSlideUpdate = false,
  exclamations,
  onSubmit,
  onInputOpenChange,
  onOwnCommentSent,
  onViewingSlideChange,
  onReturnToLatest,
  onStepSlide,
}: CommentScreenProps) {
  const [selectedKindId, setSelectedKindId] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);
  const [draftText, setDraftText] = useState("");
  const [cursorPosition, setCursorPosition] = useState<Position | null>(null);
  const cursorPositionRef = useRef<Position | null>(null);
  const [ownBubble, setOwnBubble] = useState<OwnBubble | null>(null);
  const [ownCommentCount, setOwnCommentCount] = useState(0);
  const [submission, setSubmission] = useState<"idle" | "sending" | "failed">("idle");
  const [previousSlideNumber, setPreviousSlideNumber] = useState(slideNumber);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bubbles = useExclamationBubbles(slideNumber);
  const sending = submission === "sending";
  const hasDraft = blankToNull(draftText) !== null;

  useEffect(() => {
    if (ownBubble === null) return;
    const timer = setTimeout(() => setOwnBubble(null), OWN_BUBBLE_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [ownBubble]);

  const notifyInputOpen = useEffectEvent((open: boolean) => {
    onInputOpenChange?.(open);
  });
  const previousHasDraftRef = useRef(false);
  useEffect(() => {
    if (previousHasDraftRef.current === hasDraft) return;
    previousHasDraftRef.current = hasDraft;
    notifyInputOpen(hasDraft);
  }, [hasDraft]);

  if (previousSlideNumber !== slideNumber) {
    setPreviousSlideNumber(slideNumber);
    setOwnBubble(null);
  }

  function placeReaction(targetSlideNumber: number, position: Position, kind: ExclamationKindId) {
    void onSubmit({ slideNumber: targetSlideNumber, position, kind }).catch(() => {});
  }

  function notifyOwnCommentSent() {
    setOwnCommentCount((count) => count + 1);
    onOwnCommentSent?.();
  }

  async function submitPositionedComment(
    targetSlideNumber: number,
    position: Position,
    kind: ExclamationKindId,
  ) {
    if (sending || draftText.length > EXCLAMATION_TEXT_MAX_LENGTH) return;
    const text = draftText;
    if (blankToNull(text) === null) return;
    setSubmission("sending");
    try {
      await onSubmit({ slideNumber: targetSlideNumber, position, kind, text });
    } catch {
      setSubmission("failed");
      return;
    }
    setSubmission("idle");
    setDraftText("");
    setOwnBubble({ position, kind, text });
    notifyOwnCommentSent();
  }

  async function submitPositionlessComment() {
    if (sending || draftText.length > EXCLAMATION_TEXT_MAX_LENGTH) return;
    const text = draftText;
    if (blankToNull(text) === null) return;
    setSubmission("sending");
    try {
      // 位置なしのコメントはスライドの番号を付けずに送る（ADR 137）
      await onSubmit({ kind: selectedKindId, text });
    } catch {
      setSubmission("failed");
      inputRef.current?.focus();
      return;
    }
    setSubmission("idle");
    setDraftText("");
    notifyOwnCommentSent();
    inputRef.current?.focus();
  }

  function placeAtSlide(targetSlideNumber: number, position: Position, kind: ExclamationKindId) {
    if (hasDraft) {
      void submitPositionedComment(targetSlideNumber, position, kind);
    } else {
      placeReaction(targetSlideNumber, position, kind);
    }
  }

  function handleBackgroundPress(point: Position, slide: DOMRect, targetSlideNumber: number) {
    inputRef.current?.blur();
    if (bubbles.pinnedId !== null) return bubbles.unpin();
    if (isInSlide(point, slide)) {
      placeAtSlide(targetSlideNumber, toSlideRatio(point, slide), selectedKindId);
    }
  }

  function pressExclamation(id: string) {
    inputRef.current?.blur();
    bubbles.pin(id);
  }

  function handleCursorPositionChange(position: Position | null) {
    cursorPositionRef.current = position;
    setCursorPosition(position);
  }

  const handleWindowKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented) return;
    const input = inputRef.current;
    const inputFocused = input !== null && document.activeElement === input;
    const currentCursor = cursorPositionRef.current;
    const action = commentKeyAction(
      {
        key: event.key,
        altKey: event.altKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        isComposing: event.isComposing,
        keyCode: event.keyCode,
      },
      {
        inputFocused,
        cursorOnSlide: currentCursor !== null,
        onButton: isFocusableButton(event.target),
      },
    );
    if (action === null) return;

    switch (action.type) {
      case "selectKind": {
        event.preventDefault();
        const kind = kindIdAt(action.kindIndex);
        if (kind === null) return;
        setSelectedKindId(kind);
        if (action.placeAtCursor && currentCursor !== null) {
          placeAtSlide(slideNumber, currentCursor, kind);
        }
        return;
      }
      case "stepKind": {
        event.preventDefault();
        setSelectedKindId((current) => stepKindId(current, action.delta));
        return;
      }
      case "stepSlide": {
        if (onViewingSlideChange && slides && slides.length > 1) {
          event.preventDefault();
          const delta = action.direction === "previous" ? -1 : 1;
          const nextSlide = Math.min(slides.length, Math.max(1, slideNumber + delta));
          if (nextSlide !== slideNumber) onViewingSlideChange(nextSlide);
        }
        if (onStepSlide) {
          event.preventDefault();
          onStepSlide(action.direction);
        }
        return;
      }
      case "submit": {
        event.preventDefault();
        void submitPositionlessComment();
        return;
      }
      case "blurInput": {
        event.preventDefault();
        input?.blur();
        return;
      }
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleWindowKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const showReturnToLatest =
    presenterSlide !== undefined &&
    presenterSlide !== null &&
    slideNumber !== presenterSlide &&
    onReturnToLatest !== undefined;

  return (
    <div className="flex h-dvh overflow-hidden bg-dark-bg">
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
        onCursorPositionChange={handleCursorPositionChange}
        keyboardNavigationDisabled
        footer={<KindBar selectedId={selectedKindId} onSelect={setSelectedKindId} />}
        footerAction={
          showReturnToLatest ? (
            <ReturnToLatestButton hasUpdate={hasSlideUpdate} onClick={onReturnToLatest} />
          ) : undefined
        }
        footerGap={KIND_BAR_GAP}
        footerHeight={KIND_BAR_HEIGHT}
      >
        {ownBubble !== null && ownBubble.text.trim() !== "" && <AnchoredBubble {...ownBubble} />}
        {cursorPosition !== null && (
          <CursorDraftPreview position={cursorPosition} kindId={selectedKindId} text={draftText} />
        )}
      </CommentSlideStage>
      <div className="flex h-full shrink-0 py-6 pr-6">
        <CommentPanel
          exclamations={exclamations}
          autoScrollPaused={false}
          scrollToBottomTrigger={ownCommentCount}
          footer={
            <CommentInputBar
              kindId={selectedKindId}
              value={draftText}
              onChange={(nextText) => {
                setDraftText(nextText);
                if (submission === "failed") setSubmission("idle");
              }}
              onSubmit={() => {
                void submitPositionlessComment();
              }}
              sending={sending}
              failed={submission === "failed"}
              inputRef={inputRef}
            />
          }
        />
      </div>
    </div>
  );
}
