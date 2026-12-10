// 発表画面のウィンドウの名前。同じ名前で開くと、すでに開いている発表画面のウィンドウが返る
const DISPLAY_WINDOW_NAME = "post-display";

// 表示用 URL を別のウィンドウで開く。発表画面のウィンドウをすでに開いているときは、そのウィンドウを使う。
// ブラウザは、ボタンを押した直後でないと別のウィンドウを開かせないので、押したときの処理の中で await より前に呼ぶ。
// 開けたかどうかを返す。
export function openDisplayWindow(displayUrl: string): boolean {
  // noopener を付けると、同じ名前のウィンドウを探さずに毎回新しいウィンドウを開き、戻り値も null になる。
  // 開く先は同じオリジンの発表画面なので、noopener を付けずに開く。
  // URL を空にして開くと、すでに開いているウィンドウは読み込み直さずに返り、ないときは about:blank の新しいウィンドウが返る。
  const displayWindow = window.open("", DISPLAY_WINDOW_NAME, "popup");
  if (!displayWindow) return false;
  // 同じ発表の発表画面を開いているときは、読み込み直すと全画面が解けるので、そのままにする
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
