import { screenPath } from "@shared/paths";

const DISPLAY_WINDOW_NAME = "post-display";

// 押したときの処理の中で await より前に呼び、開けたかどうかを返す
export function openDisplayWindow(joinCode: string): boolean {
  const displayUrl = new URL(screenPath(joinCode), location.origin).href;
  const displayWindow = window.open("", DISPLAY_WINDOW_NAME, "popup");
  if (!displayWindow) return false;
  if (currentHref(displayWindow) !== displayUrl) displayWindow.location.href = displayUrl;
  displayWindow.focus();
  return true;
}

// 別のオリジンへ移ったウィンドウの URL は読めない
function currentHref(target: Window): string | null {
  try {
    return target.location.href;
  } catch {
    return null;
  }
}
