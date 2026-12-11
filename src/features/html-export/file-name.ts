// ファイル名に使えない文字と制御文字
// oxlint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;
const SERVICE_NAME = "Premote";

// ファイルを作る端末のタイムゾーンで、年-月-日にする
function formatDate(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// 「Premote_発表名_日付.html」にする。日付はファイルの上の行に出す発表の日（startedAt）
export function htmlFileName(presentationName: string, startedAt: number): string {
  const name = presentationName.trim().replace(UNSAFE_CHARS, "_");
  const parts = [SERVICE_NAME, ...(name ? [name] : []), formatDate(startedAt)];
  return `${parts.join("_")}.html`;
}
