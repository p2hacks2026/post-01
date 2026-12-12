import { blankToNull, type Exclamation, type NewExclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AnchoredBubble } from "./AnchoredBubble";
import { commentKeyAction, kindIdAt, stepKindId, type CommentSlideDirection } from "./comment-keys";
import { CommentInputBar } from "./CommentInputBar";
import { CommentSlideStage } from "./CommentSlideStage";
import { CursorDraftPreview } from "./CursorDraftPreview";
import { KindBar } from "./KindBar";
import { isInSlide, toSlideRatio } from "./position";
import { useExclamationBubbles } from "./useExclamationBubbles";

const OWN_BUBBLE_MILLISECONDS = 3000;
// 種類のバーの高さと、スライドとの間の高さ
const KIND_BAR_GAP = 12;
const KIND_BAR_HEIGHT = 82;

type Position = { x: number; y: number };
type OwnBubble = { position: Position; kind: ExclamationKindId; text: string };

type CommentScreenProps = {
  slideNumber: number;
  slideImageUrl: string;
  // slideNumber 以外のスライドの「！」はスライドの上には出さない
  exclamations: readonly Exclamation[];
  // 解決すると送信に成功したものとして扱い、拒否すると入力欄に失敗を出す
  onSubmit: (exclamation: Omit<NewExclamation, "username">) => Promise<void>;
  // 入力欄に文字がある間は、呼び出し側がスライドを切り替えないようにする（#322 まで暫定）
  onInputOpenChange?: (open: boolean) => void;
  // 自分がコメントを送ったあとに呼ぶ。#320 のコメント欄をいちばん下へ動かす口
  onOwnCommentSent?: () => void;
  // ↑ / ↓ で前後のスライドへ動く口（#322 で接続する）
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
  exclamations,
  onSubmit,
  onInputOpenChange,
  onOwnCommentSent,
  onStepSlide,
}: CommentScreenProps) {
  const [selectedKindId, setSelectedKindId] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);
  const [draftText, setDraftText] = useState("");
  const [cursorPosition, setCursorPosition] = useState<Position | null>(null);
  const cursorPositionRef = useRef<Position | null>(null);
  const [ownBubble, setOwnBubble] = useState<OwnBubble | null>(null);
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

  function placeReaction(position: Position, kind: ExclamationKindId) {
    void onSubmit({ slideNumber, position, kind }).catch(() => {});
  }

  async function submitPositionedComment(position: Position, kind: ExclamationKindId) {
    if (sending || draftText.length > EXCLAMATION_TEXT_MAX_LENGTH) return;
    const text = draftText;
    if (blankToNull(text) === null) return;
    setSubmission("sending");
    try {
      await onSubmit({ slideNumber, position, kind, text });
    } catch {
      setSubmission("failed");
      return;
    }
    setSubmission("idle");
    setDraftText("");
    setOwnBubble({ position, kind, text });
    onOwnCommentSent?.();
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
    onOwnCommentSent?.();
    inputRef.current?.focus();
  }

  function placeAtSlide(position: Position, kind: ExclamationKindId) {
    if (hasDraft) {
      void submitPositionedComment(position, kind);
    } else {
      placeReaction(position, kind);
    }
  }

  function handleBackgroundPress(point: Position, slide: DOMRect) {
    inputRef.current?.blur();
    if (bubbles.pinnedId !== null) return bubbles.unpin();
    if (isInSlide(point, slide)) {
      placeAtSlide(toSlideRatio(point, slide), selectedKindId);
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
          placeAtSlide(currentCursor, kind);
        }
        return;
      }
      case "stepKind": {
        event.preventDefault();
        setSelectedKindId((current) => stepKindId(current, action.delta));
        return;
      }
      case "stepSlide": {
        if (!onStepSlide) return;
        event.preventDefault();
        onStepSlide(action.direction);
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
      case "focusInputAndType": {
        // preventDefault せずにフォーカスを移し、押した文字キーをそのまま入力欄へ通す
        input?.focus();
        return;
      }
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleWindowKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden bg-dark-bg py-6 pr-6">
      <CommentSlideStage
        slideNumber={slideNumber}
        slideImageUrl={slideImageUrl}
        exclamations={exclamations}
        bubbles={bubbles}
        onBackgroundPress={handleBackgroundPress}
        onExclamationPress={pressExclamation}
        onCursorPositionChange={handleCursorPositionChange}
        footer={<KindBar selectedId={selectedKindId} onSelect={setSelectedKindId} />}
        footerGap={KIND_BAR_GAP}
        footerHeight={KIND_BAR_HEIGHT}
      >
        {ownBubble !== null && ownBubble.text.trim() !== "" && <AnchoredBubble {...ownBubble} />}
        {hasDraft && cursorPosition !== null && (
          <CursorDraftPreview position={cursorPosition} kindId={selectedKindId} text={draftText} />
        )}
      </CommentSlideStage>
      {/* #320 マージ後は CommentPanel に差し替え、下部に CommentInputBar を置く */}
      <aside
        aria-labelledby="comment-panel-heading"
        className="flex w-92 shrink-0 flex-col justify-between gap-3 rounded-xl bg-dark-surface px-4 pt-3.5 pb-3"
      >
        <h2 id="comment-panel-heading" className="text-sm font-bold text-dark-text">
          コメント
        </h2>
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
      </aside>
    </div>
  );
}
