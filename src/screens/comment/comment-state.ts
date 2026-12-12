import type { Exclamation } from "@shared/exclamation";

// 一覧で取った「！」と WebSocket で届いた「！」には、同じ ID のものが入ることがある
export function addExclamations(
  current: readonly Exclamation[],
  incoming: readonly Exclamation[],
): Exclamation[] {
  return [...new Map([...current, ...incoming].map((item) => [item.id, item])).values()];
}

// 入力の枠が出ている間は、枠を出したときのスライドを出し続ける
export function slideToShow(currentSlide: number | null, heldSlide: number | null): number | null {
  return heldSlide ?? currentSlide;
}

// スライド上の既存の「！」にカーソルを乗せている間はカーソル追従プレビューを出さない
export function cursorDraftPosition(
  cursorPosition: { x: number; y: number } | null,
  hoveredExclamationId: string | null,
): { x: number; y: number } | null {
  return hoveredExclamationId === null ? cursorPosition : null;
}
