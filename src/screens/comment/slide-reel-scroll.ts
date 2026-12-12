// 縦に並ぶスライドどうしの間隔（Figma 1366:6731 / 1366:7219 の gap: 48px）
export const SLIDE_GAP = 48;

// 誤操作のわずかな揺れでは次のスライドへ送らないための割合（スライド 1 枚分に対する比）
const SNAP_DEADZONE_RATIO = 0.04;
// ちょうどスライドの境界をわずかに通り過ぎただけでさらに先へ飛ばないための余裕
const SNAP_BOUNDARY_EPSILON = 0.02;

export type ScrollDirection = -1 | 0 | 1;

function clampSlide(slideNumber: number, slideCount: number): number {
  if (slideCount <= 0) return 1;
  return Math.min(slideCount, Math.max(1, slideNumber));
}

// slideNumber（1 始まり）を上下中央に置くための scrollTop を返す
export function scrollTopForSlide(slideNumber: number, step: number): number {
  if (step <= 0 || slideNumber <= 1) return 0;
  return (slideNumber - 1) * step;
}

// いまの scrollTop から、画面の上下中央にいちばん近いスライド番号（1 始まり）を返す
export function closestSlideForScrollTop(
  scrollTop: number,
  step: number,
  slideCount: number,
): number {
  if (slideCount <= 1 || step <= 0) return 1;
  return clampSlide(Math.round(scrollTop / step) + 1, slideCount);
}

// スクロールが減速して止まるときの吸い付き先スライド番号を返す。
// スクロールの向きに対して先のスライドへ吸い付き、前のスライドへ巻き戻らないようにする。
export function directionalSnapSlide({
  scrollTop,
  step,
  slideCount,
  direction,
  startSlide,
}: {
  scrollTop: number;
  step: number;
  slideCount: number;
  direction: ScrollDirection;
  startSlide: number;
}): number {
  if (slideCount <= 1 || step <= 0) return 1;
  const maxScrollTop = (slideCount - 1) * step;
  const clampedScrollTop = Math.min(maxScrollTop, Math.max(0, scrollTop));
  const position = clampedScrollTop / step;
  const originTop = scrollTopForSlide(clampSlide(startSlide, slideCount), step);
  const deadzone = step * SNAP_DEADZONE_RATIO;

  if (direction === 0) {
    return clampSlide(Math.round(position) + 1, slideCount);
  }

  if (direction > 0) {
    if (clampedScrollTop <= originTop + deadzone) {
      return clampSlide(Math.round(position) + 1, slideCount);
    }
    return clampSlide(Math.ceil(position - SNAP_BOUNDARY_EPSILON) + 1, slideCount);
  }

  if (clampedScrollTop >= originTop - deadzone) {
    return clampSlide(Math.round(position) + 1, slideCount);
  }
  return clampSlide(Math.floor(position + SNAP_BOUNDARY_EPSILON) + 1, slideCount);
}

// 入力欄にフォーカスがあるかを判定する（入力中は ↑ ↓ を文字入力・カーソル移動に譲る）
export function isEditableTarget(target: EventTarget | null): boolean {
  if (target === null || typeof target !== "object") return false;
  const element = target as { tagName?: string; isContentEditable?: boolean };
  if (element.isContentEditable) return true;
  const tag = element.tagName?.toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

// コメント画面の ↑ ↓ キー操作からスライド移動量（-1 / +1 / 0）を返す
export function slideScrollKeyDelta(
  event: Pick<
    KeyboardEvent,
    "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "isComposing" | "target"
  >,
): -1 | 0 | 1 {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) {
    return 0;
  }
  if (isEditableTarget(event.target)) return 0;
  if (event.key === "ArrowUp") return -1;
  if (event.key === "ArrowDown") return 1;
  return 0;
}
