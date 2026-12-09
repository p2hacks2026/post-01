// 仕様は Figma の「！」の md（node 102:148）の「時間の表示」にある。振り返り画面と HTML 出力で使う
export function formatExclamationTime(sentAt: number, timeOrigin: number): string {
  if (sentAt < timeOrigin) return "開始前";
  const totalSeconds = Math.floor((sentAt - timeOrigin) / 1000);
  // TODO: 60分を超えたときの書き方は仕様が決まっていない。決まるまでは分の桁をそのまま増やす
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
