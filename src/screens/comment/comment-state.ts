import type { Exclamation } from "@shared/exclamation";
import type { ServerMessage } from "@shared/messages";

// 一覧で取った「！」と WebSocket で届いた「！」には、同じ ID のものが入ることがある
export function addExclamations(
  current: readonly Exclamation[],
  incoming: readonly Exclamation[],
): Exclamation[] {
  return [...new Map([...current, ...incoming].map((item) => [item.id, item])).values()];
}

export function exclamationsOnSlide(
  exclamations: readonly Exclamation[],
  slideNumber: number,
): Exclamation[] {
  return exclamations.filter((item) => item.slideNumber === slideNumber);
}

// null の現在のスライドが届いたときは、前のスライドのままにする
export function currentSlideAfter(previous: number | null, message: ServerMessage): number | null {
  switch (message.type) {
    case "snapshot":
    case "state_changed":
    case "current_slide_changed":
      return message.currentSlide ?? previous;
    case "exclamation_added":
    case "exclamation_words_added":
    case "timer_changed":
    case "slides_changed":
      return previous;
  }
}

// 入力の枠が出ている間は、枠を出したときのスライドを出し続ける
export function slideToShow(currentSlide: number | null, heldSlide: number | null): number | null {
  return heldSlide ?? currentSlide;
}
