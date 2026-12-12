import type { Exclamation } from "@shared/exclamation";

// 位置つきのコメントが置かれた直後に、文章をスライドの上へ自動で出す時間
export const AUTO_BUBBLE_DURATION_MS = 3000;
// スライド上の点にカーソルを止めてから文章が出るまでの時間
export const HOVER_DWELL_DURATION_MS = 500;

export type AutoShownBubble = {
  id: string;
  expiresAt: number;
};

export type HoverDwell = {
  id: string;
  activatesAt: number;
};

export type PositionedBubbleOptions = {
  // 点を押して文章を出したままにする動きの on/off
  enablePin?: boolean;
  autoDurationMs?: number;
  hoverDwellMs?: number;
};

export type PositionedBubbleState = {
  viewingSlide: number;
  enablePin: boolean;
  autoDurationMs: number;
  hoverDwellMs: number;
  // 現在見ているスライドで届いた位置つきコメントの3秒自動表示
  autoShown: readonly AutoShownBubble[];
  // 点の上でカーソルを止めている途中の待機状態
  pendingHover: HoverDwell | null;
  // 点の上で0.5秒止めて文章を出しているコメントID
  hoveredDotId: string | null;
  // 点を押して文章を出したままにしているコメントID
  pinnedDotId: string | null;
  // コメント欄の位置つきコメントにカーソルを乗せているコメントID
  hoveredCommentId: string | null;
};

// 位置と空白以外の文章の両方を持つ「！」だけを、スライド上の文章表示・相互強調の対象にする
export function isPositionedComment(exclamation: Pick<Exclamation, "position" | "text">): boolean {
  return (
    exclamation.position !== null && exclamation.text !== null && exclamation.text.trim() !== ""
  );
}

export function createPositionedBubbleState(
  viewingSlide: number,
  options?: PositionedBubbleOptions,
): PositionedBubbleState {
  return {
    viewingSlide,
    enablePin: options?.enablePin ?? true,
    autoDurationMs: options?.autoDurationMs ?? AUTO_BUBBLE_DURATION_MS,
    hoverDwellMs: options?.hoverDwellMs ?? HOVER_DWELL_DURATION_MS,
    autoShown: [],
    pendingHover: null,
    hoveredDotId: null,
    pinnedDotId: null,
    hoveredCommentId: null,
  };
}

// 表示中のスライドが切り替わったら、前スライドの自動表示・ホバー・固定をすべて解除する
export function onSlideChange(
  state: PositionedBubbleState,
  viewingSlide: number,
): PositionedBubbleState {
  if (state.viewingSlide === viewingSlide) return state;
  return {
    ...state,
    viewingSlide,
    autoShown: [],
    pendingHover: null,
    hoveredDotId: null,
    pinnedDotId: null,
  };
}

// 自分・ほかの人を問わず、今見ているスライドに新しく置かれた位置つきコメントだけを一定時間自動表示する。
// 別スライドを見ている間に届いたものは無視し、あとで移動しても点だけにする
export function onExclamationArrived(
  state: PositionedBubbleState,
  exclamation: Pick<Exclamation, "id" | "slideNumber" | "position" | "text">,
  now: number,
): PositionedBubbleState {
  if (exclamation.slideNumber !== state.viewingSlide) return state;
  if (!isPositionedComment(exclamation)) return state;
  if (state.autoShown.some((item) => item.id === exclamation.id)) return state;
  if (state.autoDurationMs <= 0) return state;
  return {
    ...state,
    autoShown: [...state.autoShown, { id: exclamation.id, expiresAt: now + state.autoDurationMs }],
  };
}

// 点の上へカーソルが入ったとき、0.5秒静止したあとに表示できるよう待機を始める
export function onDotPointerEnter(
  state: PositionedBubbleState,
  id: string,
  now: number,
): PositionedBubbleState {
  if (state.hoveredDotId === id) {
    return state.pendingHover === null ? state : { ...state, pendingHover: null };
  }
  if (state.hoverDwellMs <= 0) {
    return {
      ...state,
      pendingHover: null,
      hoveredDotId: id,
    };
  }
  return {
    ...state,
    pendingHover: { id, activatesAt: now + state.hoverDwellMs },
    hoveredDotId: null,
  };
}

// 点からカーソルが離れたとき、待機タイマーまたは表示中のホバー状態を解除する
export function onDotPointerLeave(state: PositionedBubbleState, id: string): PositionedBubbleState {
  const clearPending = state.pendingHover?.id === id;
  const clearHovered = state.hoveredDotId === id;
  if (!clearPending && !clearHovered) return state;
  return {
    ...state,
    pendingHover: clearPending ? null : state.pendingHover,
    hoveredDotId: clearHovered ? null : state.hoveredDotId,
  };
}

// 点を押したとき、enablePin が有効なら文章を固定する
export function onDotPress(state: PositionedBubbleState, id: string): PositionedBubbleState {
  if (!state.enablePin) return state;
  const clearPending = state.pendingHover?.id === id;
  if (state.pinnedDotId === id && !clearPending) return state;
  return {
    ...state,
    pendingHover: clearPending ? null : state.pendingHover,
    pinnedDotId: id,
  };
}

// ほかの場所を押したとき、点の固定を解除する
export function onBackgroundPress(state: PositionedBubbleState): PositionedBubbleState {
  if (state.pinnedDotId === null) return state;
  return {
    ...state,
    pinnedDotId: null,
  };
}

// コメント欄の位置つきコメントにカーソルが乗ったとき、相互強調の対象にする
export function onCommentPointerEnter(
  state: PositionedBubbleState,
  id: string,
): PositionedBubbleState {
  if (state.hoveredCommentId === id) return state;
  return {
    ...state,
    hoveredCommentId: id,
  };
}

// コメント欄のコメントからカーソルが離れたとき、そのコメントの相互強調を解除する
export function onCommentPointerLeave(
  state: PositionedBubbleState,
  id: string,
): PositionedBubbleState {
  if (state.hoveredCommentId !== id) return state;
  return {
    ...state,
    hoveredCommentId: null,
  };
}

// 指定時刻 now までに満了した3秒自動表示を消し、0.5秒静止が完了したホバーを有効にする
export function tickPositionedBubbles(
  state: PositionedBubbleState,
  now: number,
): PositionedBubbleState {
  const autoShown = state.autoShown.filter((item) => item.expiresAt > now);
  const autoChanged = autoShown.length !== state.autoShown.length;
  const activateHover = state.pendingHover !== null && state.pendingHover.activatesAt <= now;
  if (!autoChanged && !activateHover) return state;
  return {
    ...state,
    autoShown: autoChanged ? autoShown : state.autoShown,
    pendingHover: activateHover ? null : state.pendingHover,
    hoveredDotId: activateHover ? state.pendingHover!.id : state.hoveredDotId,
  };
}

// 次にタイマーで状態が変わる時刻（ms）を返す。待機中のタイマーがなければ null
export function getNextTimerAt(state: PositionedBubbleState): number | null {
  let next: number | null = state.pendingHover?.activatesAt ?? null;
  for (const item of state.autoShown) {
    if (next === null || item.expiresAt < next) {
      next = item.expiresAt;
    }
  }
  return next;
}

// 置かれた直後の自動表示中かどうか
export function isAutoShown(state: PositionedBubbleState, id: string): boolean {
  return state.autoShown.some((item) => item.id === id);
}

// スライドの上に文章を出すかどうか（3秒自動表示・点ホバー静止・点クリック固定）
export function isBubbleVisible(state: PositionedBubbleState, id: string): boolean {
  return state.hoveredDotId === id || state.pinnedDotId === id || isAutoShown(state, id);
}

// スライド上の点を強調（拡大＋白縁）するかどうか（コメント欄ホバー・点ホバー静止・点クリック固定）
export function isDotHighlighted(state: PositionedBubbleState, id: string): boolean {
  return state.hoveredCommentId === id || state.hoveredDotId === id || state.pinnedDotId === id;
}

// コメント欄の行に背景を付けるかどうか（コメント欄ホバー・点の上でホバー静止またはクリック固定で文章が出たとき）
export function isCommentHighlighted(state: PositionedBubbleState, id: string): boolean {
  return state.hoveredCommentId === id || state.hoveredDotId === id || state.pinnedDotId === id;
}
