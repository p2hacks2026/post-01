import { blankToNull, type Exclamation, type NewExclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AnchoredBubble } from "./AnchoredBubble";
import { commentKeyAction, kindIdAt, stepKindId, type CommentSlideDirection } from "./comment-keys";
import { countsOf, mineOf, type CommentReactions } from "./comment-reactions";
import { cursorDraftPosition } from "./comment-state";
import { CommentInputBar } from "./CommentInputBar";
import { CommentPanel } from "./CommentPanel";
import { CommentReactionRow } from "./CommentReactionRow";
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
  reactions: CommentReactions;
  // on が true なら付け、false なら外す
  onReact: (exclamationId: string, kind: ExclamationKindId, on: boolean) => void;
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

export function CommentScreen({
  slideNumber,
  slideImageUrl,
  slides,
  presenterSlide,
  hasSlideUpdate = false,
  exclamations,
  reactions,
  onReact,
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
  const keyboardFocusedRef = useRef<Element | null>(null);
  const [ownBubble, setOwnBubble] = useState<OwnBubble | null>(null);
  const [ownCommentCount, setOwnCommentCount] = useState(0);
  const [submission, setSubmission] = useState<"idle" | "sending" | "failed">("idle");
  const [previousSlideNumber, setPreviousSlideNumber] = useState(slideNumber);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // 種類を選ぶ一覧を出しているコメント。出している間はコメント欄を自動で動かさない
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const bubbles = useExclamationBubbles(slideNumber);
  const previewPosition = cursorDraftPosition(cursorPosition, bubbles.hoveredId);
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

  const handleWindowKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || pickerFor !== null) return;
    const input = inputRef.current;
    const inputFocused = input !== null && document.activeElement === input;
    // ADR 109 と同じく、focusin の時点で :focus-visible だったボタンだけ Enter を任せる
    const keyboardFocused = keyboardFocusedRef.current;
    const onKeyboardFocusedButton =
      keyboardFocused !== null &&
      keyboardFocused === event.target &&
      keyboardFocused.closest("button") !== null;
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
        onButton: onKeyboardFocusedButton,
      },
    );
    if (action === null) return;

    switch (action.type) {
      case "selectKind": {
        event.preventDefault();
        event.stopPropagation();
        const kind = kindIdAt(action.kindIndex);
        if (kind !== null) setSelectedKindId(kind);
        return;
      }
      case "stepKind": {
        event.preventDefault();
        event.stopPropagation();
        setSelectedKindId((current) => stepKindId(current, action.delta));
        return;
      }
      case "stepSlide": {
        if (onViewingSlideChange && slides && slides.length > 1) {
          event.preventDefault();
          event.stopPropagation();
          const delta = action.direction === "previous" ? -1 : 1;
          const nextSlide = Math.min(slides.length, Math.max(1, slideNumber + delta));
          if (nextSlide !== slideNumber) onViewingSlideChange(nextSlide);
        }
        if (onStepSlide) {
          event.preventDefault();
          event.stopPropagation();
          onStepSlide(action.direction);
        }
        return;
      }
      case "submit": {
        event.preventDefault();
        event.stopPropagation();
        void submitPositionlessComment();
        return;
      }
      case "blurInput": {
        event.preventDefault();
        event.stopPropagation();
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
    const onFocusIn = (event: FocusEvent) => {
      const { target } = event;
      keyboardFocusedRef.current =
        target instanceof Element && target.matches(":focus-visible") ? target : null;
    };
    window.addEventListener("keydown", listener, true);
    window.addEventListener("focusin", onFocusIn, true);
    return () => {
      window.removeEventListener("keydown", listener, true);
      window.removeEventListener("focusin", onFocusIn, true);
    };
  }, []);

  const showReturnToLatest =
    presenterSlide !== undefined &&
    presenterSlide !== null &&
    slideNumber !== presenterSlide &&
    onReturnToLatest !== undefined;
  const shownOwnBubble = ownBubble !== null && ownBubble.text.trim() !== "" ? ownBubble : null;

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
        bubbleHiddenAt={shownOwnBubble?.position}
        onBackgroundPress={handleBackgroundPress}
        onExclamationPress={pressExclamation}
        onCursorPositionChange={setCursorPosition}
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
        {shownOwnBubble !== null && (
          <AnchoredBubble
            position={shownOwnBubble.position}
            text={shownOwnBubble.text}
            character={shownOwnBubble.kind}
          />
        )}
        {previewPosition !== null && (
          <CursorDraftPreview position={previewPosition} kindId={selectedKindId} text={draftText} />
        )}
      </CommentSlideStage>
      <div className="flex h-full shrink-0 py-6 pr-6">
        <CommentPanel
          exclamations={exclamations}
          autoScrollPaused={pickerFor !== null}
          scrollToBottomTrigger={ownCommentCount}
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
