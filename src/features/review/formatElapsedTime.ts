// sentAt と timeOrigin は、どちらもミリ秒の時刻。60分を超えても時間の桁を作らず、分のまま数える
export function formatElapsedTime(sentAt: number, timeOrigin: number): string {
  if (sentAt < timeOrigin) {
    return "開始前";
  }
  const totalSeconds = Math.floor((sentAt - timeOrigin) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
