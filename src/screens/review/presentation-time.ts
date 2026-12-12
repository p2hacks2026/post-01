// 仕様は Figma の振り返り画面の md（node 148:2）の「日付・発表した長さ」にある。振り返り画面と HTML 出力で使う
// 日付は startedAt の日、長さは「！」の時間と同じ起点（timeOrigin）から endedAt まで。端末のタイムゾーンで出す
export function formatPresentationTime(
  startedAt: number,
  timeOrigin: number,
  endedAt: number,
): string {
  const start = new Date(startedAt);
  const totalSeconds = Math.floor((endedAt - timeOrigin) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${start.getMonth() + 1}月${start.getDate()}日　発表時間：${minutes}分${seconds}秒`;
}
