import type { Exclamation } from "@shared/exclamation";

// 一覧で取った「！」と WebSocket で届いた「！」には、同じ ID のものが入ることがある
export function addExclamations(
  current: readonly Exclamation[],
  incoming: readonly Exclamation[],
): Exclamation[] {
  return [...new Map([...current, ...incoming].map((item) => [item.id, item])).values()];
}

// スライド上の既存の「！」にカーソルを乗せている間はカーソル追従プレビューを出さない
export function cursorDraftPosition(
  cursorPosition: { x: number; y: number } | null,
  hoveredExclamationId: string | null,
): { x: number; y: number } | null {
  return hoveredExclamationId === null ? cursorPosition : null;
}
