import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { isSubmitKey } from "../../components/submit-key";

export type CommentKeyEvent = {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  isComposing: boolean;
  keyCode: number;
  repeat?: boolean;
};

export type CommentKeyContext = {
  inputFocused: boolean;
  cursorOnSlide: boolean;
  // キーボードでフォーカスを移したボタン上では Enter をボタンに任せる（ADR 109）
  onButton?: boolean;
};

export type CommentSlideDirection = "previous" | "next";

export type CommentKeyAction =
  | { type: "selectKind"; kindIndex: number; placeAtCursor: boolean }
  | { type: "stepKind"; delta: -1 | 1 }
  | { type: "stepSlide"; direction: CommentSlideDirection }
  | { type: "submit" }
  | { type: "blurInput" }
  | { type: "focusInputAndType" };

function hasShortcutModifier(event: Pick<CommentKeyEvent, "altKey" | "ctrlKey" | "metaKey">) {
  return event.altKey || event.ctrlKey || event.metaKey;
}

function isComposingEvent(event: Pick<CommentKeyEvent, "isComposing" | "keyCode">) {
  return event.isComposing || event.keyCode === 229;
}

// 種類のバーの左からの番号（1〜kindCount）を 0 始まりの添字にする
function kindIndexOfKey(key: string, kindCount: number): number | null {
  if (key.length !== 1 || key < "1" || key > "9") return null;
  const index = Number(key) - 1;
  return index >= 0 && index < kindCount ? index : null;
}

// コメント画面のキー操作の純粋判定。仕様は Figma の「コメント画面の改善｜仕様」の「キー操作」にある
export function commentKeyAction(
  event: CommentKeyEvent,
  context: CommentKeyContext,
  kindCount: number = EXCLAMATION_KINDS.length,
): CommentKeyAction | null {
  if (hasShortcutModifier(event)) return null;

  if (context.inputFocused) {
    if (event.shiftKey) return null;
    if (isSubmitKey(event)) return { type: "submit" };
    if (event.key === "Escape" && !isComposingEvent(event)) return { type: "blurInput" };
    return null;
  }

  // 日本語 IME が有効なまま入力欄外で文字を打ち始めたときは、Process キーで入力欄へ移す
  if (!event.isComposing && event.key === "Process") {
    return { type: "focusInputAndType" };
  }
  if (isComposingEvent(event)) return null;

  if (!event.shiftKey) {
    const kindIndex = kindIndexOfKey(event.key, kindCount);
    if (kindIndex !== null) {
      return {
        type: "selectKind",
        kindIndex,
        placeAtCursor: context.cursorOnSlide && !event.repeat,
      };
    }
    if (event.key === "ArrowLeft") return { type: "stepKind", delta: -1 };
    if (event.key === "ArrowRight") return { type: "stepKind", delta: 1 };
    if (event.key === "ArrowUp") return { type: "stepSlide", direction: "previous" };
    if (event.key === "ArrowDown") return { type: "stepSlide", direction: "next" };
    if (isSubmitKey(event)) {
      return context.onButton ? null : { type: "submit" };
    }
  }

  // スペースはボタンの起動と重なり、空コメントのきっかけにもなるため除外する
  if (event.key.length === 1 && event.key !== " ") {
    return { type: "focusInputAndType" };
  }

  return null;
}

export function kindIdAt(index: number): ExclamationKindId | null {
  return EXCLAMATION_KINDS[index]?.id ?? null;
}

// 選んでいる種類を delta だけ動かし、端では反対の端へ移る
export function stepKindId(currentId: ExclamationKindId, delta: -1 | 1): ExclamationKindId {
  const index = EXCLAMATION_KINDS.findIndex((kind) => kind.id === currentId);
  const count = EXCLAMATION_KINDS.length;
  const nextIndex = ((index === -1 ? 0 : index) + delta + count) % count;
  return EXCLAMATION_KINDS[nextIndex]!.id;
}
