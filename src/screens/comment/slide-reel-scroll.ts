// 縦に並ぶスライドどうしの間隔（Figma 1366:6731 / 1366:7219 の gap: 48px）
export const SLIDE_GAP = 48;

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
