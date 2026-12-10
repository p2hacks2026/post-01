// ファイル名に使えない文字と制御文字
// oxlint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;
const FALLBACK_NAME = "presentation";

// 発表名の初期値は元の PDF のファイル名から .pdf を外した値なので、書き換えていなければ元の名前の拡張子を .html に替えた名前になる
export function htmlFileName(presentationName: string): string {
  const name = presentationName.trim().replace(UNSAFE_CHARS, "_");
  return `${name || FALLBACK_NAME}.html`;
}
