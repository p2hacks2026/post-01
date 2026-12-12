import { blankToNull, type Exclamation, type NewExclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { commentKeyAction, kindIdAt, stepKindId, type CommentSlideDirection } from "./comment-keys";
import { countsOf, mineOf, type CommentReactions } from "./comment-reactions";
import { cursorDraftPosition } from "./comment-state";
import { CommentInputBar } from "./CommentInputBar";
import { CommentPanel } from "./CommentPanel";
import { CommentReactionRow } from "./CommentReactionRow";
import { CommentSlideStage } from "./CommentSlideStage";
import { CursorDraftPreview } from "./CursorDraftPreview";
import { KindBar } from "./KindBar";
import { isInSlide, toSlideRatio } from "./position";
import type { PositionedBubbleOptions } from "./positioned-bubble-state";
import {
  type ArrivedExclamation,
  type ExclamationBubbles,
  useExclamationBubbles,
} from "./useExclamationBubbles";
import { useSlideAnimations } from "./useSlideAnimations";

// 種類のバーの高さと、スライドとの間の高さ。
// 間には、バーの上に出る種類の名前（バーの上端から 15.25px）が、スライドを囲む枠（外側に 4px）から 4px ほど離れて収まる
const KIND_BAR_GAP = 24;
const KIND_BAR_HEIGHT = 82;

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
  // 解決すると送信に成功したものとして扱い、拒否すると入力欄に失敗を出す
  onSubmit: (exclamation: Omit<NewExclamation, "username">) => Promise<void>;
  // 入力欄に文字がある間は、呼び出し側がスライドを切り替えないようにする（#322 まで暫定）
  onInputOpenChange?: (open: boolean) => void;
  // 自分がコメントを送ったあとに呼ぶ
  onOwnCommentSent?: () => void;
  // ↑ / ↓ で前後のスライドへ動く口（#322 で接続する）
  onStepSlide?: (direction: CommentSlideDirection) => void;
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
  onOwnCommentSent,
  onStepSlide,
}: CommentScreenProps) {
  const [selectedKindId, setSelectedKindId] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);
  const [draftText, setDraftText] = useState("");
  const [cursorPosition, setCursorPosition] = useState<Position | null>(null);
  const keyboardFocusedRef = useRef<Element | null>(null);
  const [ownCommentCount, setOwnCommentCount] = useState(0);
  const [submission, setSubmission] = useState<"idle" | "sending" | "failed">("idle");
  const inputRef = useRef<HTMLTextAreaElement>(null);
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
  const previewPosition = cursorDraftPosition(cursorPosition, bubbles.hoveredId);
  const sending = submission === "sending";
  const hasDraft = blankToNull(draftText) !== null;

  const notifyInputOpen = useEffectEvent((open: boolean) => {
    onInputOpenChange?.(open);
  });
  const previousHasDraftRef = useRef(false);
  useEffect(() => {
    if (previousHasDraftRef.current === hasDraft) return;
    previousHasDraftRef.current = hasDraft;
    notifyInputOpen(hasDraft);
  }, [hasDraft]);

  function placeReaction(position: Position, kind: ExclamationKindId) {
    void onSubmit({ slideNumber, position, kind }).catch(() => {});
  }

  function notifyOwnCommentSent() {
    setOwnCommentCount((count) => count + 1);
    onOwnCommentSent?.();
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

  function placeAtSlide(position: Position, kind: ExclamationKindId) {
    if (hasDraft) {
      void submitPositionedComment(position, kind);
    } else {
      placeReaction(position, kind);
    }
  }

  function handleBackgroundPress(point: Position, slide: DOMRect) {
    inputRef.current?.blur();
    if (isInSlide(point, slide)) {
      placeAtSlide(toSlideRatio(point, slide), selectedKindId);
    }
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
        if (!onStepSlide) return;
        event.preventDefault();
        event.stopPropagation();
        onStepSlide(action.direction);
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

  return (
    <div className="flex h-dvh overflow-hidden bg-dark-bg py-6 pr-6">
      <CommentSlideStage
        slideNumber={slideNumber}
        slideImageUrl={slideImageUrl}
        exclamations={exclamations}
        bubbles={bubbles}
        animations={animations}
        onBackgroundPress={handleBackgroundPress}
        onCursorPositionChange={setCursorPosition}
        footer={<KindBar selectedId={selectedKindId} onSelect={setSelectedKindId} />}
        footerGap={KIND_BAR_GAP}
        footerHeight={KIND_BAR_HEIGHT}
      >
        {previewPosition !== null && (
          <CursorDraftPreview position={previewPosition} kindId={selectedKindId} text={draftText} />
        )}
      </CommentSlideStage>
      <CommentPanel
        exclamations={exclamations}
        autoScrollPaused={pickerFor !== null}
        isCommentHighlighted={bubbles.isCommentHighlighted}
        onCommentHoverChange={bubbles.setCommentHovered}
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
  );
}
