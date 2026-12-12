export type SlideFollowState = {
  presenterSlide: number | null;
  viewingSlide: number | null;
  hasUpdate: boolean;
};

export function visibleSlideCount(
  maxShownSlide: number,
  currentSlide: number | null,
  total: number,
) {
  return Math.min(total, Math.max(maxShownSlide, currentSlide ?? 0));
}

export function clampSlideNumber(slide: number, count: number) {
  return Math.min(count, Math.max(1, slide));
}

export function createSlideFollowState(presenterSlide: number | null): SlideFollowState {
  return { presenterSlide, viewingSlide: presenterSlide, hasUpdate: false };
}

// 発表者の前進・後退は、現在のスライドを見ていて入力欄が空のときだけ追う。
export function onPresenterSlideChanged(
  state: SlideFollowState,
  presenterSlide: number | null,
  count: number,
  hasDraftText: boolean,
): SlideFollowState {
  if (
    count === 0 ||
    state.viewingSlide === null ||
    state.presenterSlide === null ||
    (state.viewingSlide === state.presenterSlide && !hasDraftText)
  ) {
    return createSlideFollowState(presenterSlide);
  }
  const viewingSlide = clampSlideNumber(state.viewingSlide, count);
  return {
    presenterSlide,
    viewingSlide,
    hasUpdate:
      presenterSlide !== null &&
      viewingSlide !== presenterSlide &&
      (state.hasUpdate || presenterSlide !== state.presenterSlide),
  };
}

export function selectViewingSlide(
  state: SlideFollowState,
  viewingSlide: number,
): SlideFollowState {
  return {
    ...state,
    viewingSlide,
    hasUpdate: state.hasUpdate && viewingSlide !== state.presenterSlide,
  };
}

export function returnToLatest(state: SlideFollowState): SlideFollowState {
  return state.presenterSlide === null ? state : createSlideFollowState(state.presenterSlide);
}
