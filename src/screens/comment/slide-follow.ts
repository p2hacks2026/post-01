import type { Exclamation } from "@shared/exclamation";
import type { ServerMessage } from "@shared/messages";

export type SlideFollowState = {
  // 発表者がいま出しているスライド番号（開始前などで未確定のときは null）
  presenterSlide: number | null;
  // 聴取者がいま見ているスライド番号（1 始まり、未確定のときは null）
  viewingSlide: number | null;
  // 発表者が出した中で最大のスライド番号（一度も出ていないときは 0）
  maxShownSlide: number;
  // 自動追従していない間に発表者がスライドを切り替えたか
  hasUpdate: boolean;
};

export type SlideFollowOptions = {
  // 入力欄に文字がある間は自動でついていかない
  hasDraftText: boolean;
};

// 発表者が出した最大スライド番号を、現在スライド番号と合わせて更新する
export function nextMaxShownSlide(maxShownSlide: number, currentSlide: number | null): number {
  const safeMax = Math.max(0, maxShownSlide);
  if (currentSlide === null || currentSlide < 1) return safeMax;
  return Math.max(safeMax, currentSlide);
}

// WebSocket のメッセージから、発表者が出した最大スライド番号を更新する
export function maxShownSlideAfterMessage(maxShownSlide: number, message: ServerMessage): number {
  switch (message.type) {
    case "current_slide_changed":
      return nextMaxShownSlide(maxShownSlide, message.currentSlide);
    case "snapshot":
    case "state_changed":
      return nextMaxShownSlide(maxShownSlide, message.currentSlide);
    default:
      return Math.max(0, maxShownSlide);
  }
}

// 縦に並べるスライド枚数（1..visibleSlideCount）を返す
export function visibleSlideCount(
  maxShownSlide: number,
  currentSlide: number | null,
  totalSlides: number,
): number {
  if (totalSlides <= 0) return 0;
  return Math.min(totalSlides, nextMaxShownSlide(maxShownSlide, currentSlide));
}

function clampSlideNumber(slideNumber: number, maxSlide: number): number {
  return Math.min(maxSlide, Math.max(1, slideNumber));
}

// スライド追従の初期状態を作る
export function createSlideFollowState({
  presenterSlide,
  maxShownSlide,
  totalSlides,
}: {
  presenterSlide: number | null;
  maxShownSlide: number;
  totalSlides: number;
}): SlideFollowState {
  const nextMax = visibleSlideCount(maxShownSlide, presenterSlide, totalSlides);
  const clampedPresenter =
    presenterSlide === null || nextMax === 0 ? null : clampSlideNumber(presenterSlide, nextMax);
  return {
    presenterSlide: clampedPresenter,
    viewingSlide: clampedPresenter,
    maxShownSlide: nextMax,
    hasUpdate: false,
  };
}

// 発表者がスライドを切り替えたときの次の状態を返す
export function onPresenterSlideChanged(
  state: SlideFollowState,
  nextPresenterSlide: number | null,
  totalSlides: number,
  options: SlideFollowOptions,
): SlideFollowState {
  const nextMax = visibleSlideCount(state.maxShownSlide, nextPresenterSlide, totalSlides);
  if (nextPresenterSlide === null || nextMax === 0) {
    return {
      ...state,
      presenterSlide: null,
      maxShownSlide: nextMax,
      viewingSlide:
        state.viewingSlide === null || nextMax === 0
          ? null
          : clampSlideNumber(state.viewingSlide, nextMax),
      hasUpdate: false,
    };
  }

  const clampedPresenter = clampSlideNumber(nextPresenterSlide, nextMax);

  // 初めて発表者のスライドが確定したときはそのまま表示する
  if (state.presenterSlide === null || state.viewingSlide === null) {
    return {
      presenterSlide: clampedPresenter,
      viewingSlide: clampedPresenter,
      maxShownSlide: nextMax,
      hasUpdate: false,
    };
  }

  // 発表者のスライドが変わっていないときは、追従状態や更新フラグをそのまま保つ
  if (clampedPresenter === state.presenterSlide) {
    return {
      ...state,
      maxShownSlide: nextMax,
      viewingSlide: clampSlideNumber(state.viewingSlide, nextMax),
    };
  }

  const viewingCurrentSlide = state.viewingSlide === state.presenterSlide;

  // 発表者の現在スライドを見ていて入力欄が空なら、前進も後退も自動でついていく
  if (viewingCurrentSlide && !options.hasDraftText) {
    return {
      presenterSlide: clampedPresenter,
      viewingSlide: clampedPresenter,
      maxShownSlide: nextMax,
      hasUpdate: false,
    };
  }

  const clampedViewing = clampSlideNumber(state.viewingSlide, nextMax);
  // 発表者が切り替えた先がたまたまいま見ているスライドと一致したときは、更新通知は不要
  const hasUpdate = clampedViewing !== clampedPresenter;

  return {
    presenterSlide: clampedPresenter,
    viewingSlide: clampedViewing,
    maxShownSlide: nextMax,
    hasUpdate,
  };
}

// 発表の引き直しや WebSocket 受信で maxShownSlide / totalSlides が変わったときに上限を合わせる
export function syncSlideRange(
  state: SlideFollowState,
  maxShownSlide: number,
  totalSlides: number,
): SlideFollowState {
  const nextMax = visibleSlideCount(
    Math.max(state.maxShownSlide, maxShownSlide),
    state.presenterSlide,
    totalSlides,
  );
  if (nextMax === 0) {
    return {
      presenterSlide: null,
      viewingSlide: null,
      maxShownSlide: 0,
      hasUpdate: false,
    };
  }
  const nextPresenter =
    state.presenterSlide === null ? null : clampSlideNumber(state.presenterSlide, nextMax);
  const nextViewing =
    state.viewingSlide === null ? nextPresenter : clampSlideNumber(state.viewingSlide, nextMax);
  const hasUpdate =
    nextPresenter !== null && nextViewing !== null && nextViewing !== nextPresenter
      ? state.hasUpdate
      : false;
  return {
    presenterSlide: nextPresenter,
    viewingSlide: nextViewing,
    maxShownSlide: nextMax,
    hasUpdate,
  };
}

// スクロールや ↑ ↓ で見ているスライドを移したときの次の状態を返す
export function selectViewingSlide(
  state: SlideFollowState,
  slideNumber: number,
  totalSlides: number,
): SlideFollowState {
  const maxSlide = visibleSlideCount(state.maxShownSlide, state.presenterSlide, totalSlides);
  if (maxSlide === 0) return state;
  const clamped = clampSlideNumber(slideNumber, maxSlide);
  const isLatest = state.presenterSlide !== null && clamped === state.presenterSlide;
  return {
    ...state,
    maxShownSlide: maxSlide,
    viewingSlide: clamped,
    hasUpdate: isLatest ? false : state.hasUpdate,
  };
}

// 「最新のスライドに戻る」を押したときの次の状態を返す
export function returnToLatest(state: SlideFollowState): SlideFollowState {
  if (state.presenterSlide === null) return state;
  return {
    ...state,
    viewingSlide: state.presenterSlide,
    hasUpdate: false,
  };
}

// 「最新のスライドに戻る」ボタンを出すべきか（見ているスライドが発表者の現在スライドと違うとき）
export function shouldShowReturnToLatest(state: SlideFollowState): boolean {
  return (
    state.presenterSlide !== null &&
    state.viewingSlide !== null &&
    state.viewingSlide !== state.presenterSlide
  );
}

// コメント欄で、前のスライドに置いた位置つきのコメントにだけ「スライド N」を返す。
// 位置なしのコメントは発表者の現在スライドへのものなので出さない。
export function pastSlideTagForComment(
  comment: Pick<Exclamation, "slideNumber" | "position">,
  currentSlideNumber: number | null,
): string | null {
  if (comment.position === null) return null;
  if (currentSlideNumber === null) return null;
  if (comment.slideNumber >= currentSlideNumber) return null;
  return `スライド ${comment.slideNumber}`;
}
