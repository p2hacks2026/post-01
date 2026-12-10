// 発表を作るときの発表名の初期値。元の PDF のファイル名から末尾の .pdf を外す。
// 拡張子だけのファイル名は、発表名が空にならないようにそのまま使う
export function presentationNameFromFilename(filename: string) {
  return filename.replace(/(?<=.)\.pdf$/i, "");
}
