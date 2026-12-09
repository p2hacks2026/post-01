// 表示用 URL を別のウィンドウで開く。発表準備画面と発表者ツール画面の「発表画面を開く」で使う
export function openDisplayWindow(displayUrl: string) {
  window.open(displayUrl, "_blank", "popup,noopener,noreferrer");
}
