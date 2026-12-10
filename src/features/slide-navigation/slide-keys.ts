export type SlideKeyEvent = Pick<
  KeyboardEvent,
  "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "isComposing"
>;

// 前後のスライドに切り替えるキーなら -1 か 1 を返し、それ以外のキーは null を返す
export function slideStepForKey(event: SlideKeyEvent): -1 | 1 | null {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) {
    return null;
  }
  switch (event.key) {
    case "ArrowLeft":
      return -1;
    case "ArrowRight":
    case " ":
      return 1;
    default:
      return null;
  }
}
