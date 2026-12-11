import { screenPath } from "@shared/paths";

const DISPLAY_WINDOW_NAME = "post-display";

// 押したときの処理の中で await より前に呼び、開けたかどうかを返す
export function openDisplayWindow(joinCode: string): boolean {
  const displayUrl = new URL(screenPath(joinCode), location.origin).href;
  const displayWindow = window.open("", DISPLAY_WINDOW_NAME, "popup");
  if (!displayWindow) return false;
  const href = currentHref(displayWindow);
  // 新しく開いた空のウィンドウは、表示用 URL が描かれるまで白く光るので、開いた側の背景で塗る
  if (href === "about:blank") {
    displayWindow.document.documentElement.style.backgroundColor = getComputedStyle(
      document.documentElement,
    ).backgroundColor;
  }
  if (href !== displayUrl) displayWindow.location.href = displayUrl;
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
