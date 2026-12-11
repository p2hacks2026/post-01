// ファイル名に使えない文字と制御文字
// oxlint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;
const SERVICE_NAME = "Premote";
// 多くのファイルシステムはファイル名を UTF-8 で255バイトまでにしている
const MAX_FILE_NAME_BYTES = 255;

const encoder = new TextEncoder();

function byteLength(text: string): number {
  return encoder.encode(text).length;
}

// 先頭から1文字（コードポイント）ずつ数え、maxBytes に収まる所までを残す
function truncateToBytes(text: string, maxBytes: number): string {
  let bytes = 0;
  let end = 0;
  for (const char of text) {
    bytes += byteLength(char);
    if (bytes > maxBytes) break;
    end += char.length;
  }
  return text.slice(0, end);
}

// ファイルを作る端末のタイムゾーンで、年-月-日にする
function formatDate(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// 「Premote_発表名_日付.html」にする。日付はファイルの上の行に出す発表の日（startedAt）
// 長すぎるときは日付を残すために発表名を切る
export function htmlFileName(presentationName: string, startedAt: number): string {
  const date = formatDate(startedAt);
  const nameBytes = MAX_FILE_NAME_BYTES - byteLength(`${SERVICE_NAME}__${date}.html`);
  const name = truncateToBytes(
    presentationName.trim().replace(UNSAFE_CHARS, "_"),
    nameBytes,
  ).trimEnd();
  const parts = [SERVICE_NAME, ...(name ? [name] : []), date];
  return `${parts.join("_")}.html`;
}
