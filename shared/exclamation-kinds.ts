// 種類の名前と色の仕様は Figma の「色」の md（node 233:3420）の「！色」にある。
// 並び順は、コメント画面の種類のバーに出す順である（仕様は Figma の「コメント画面の改善｜仕様」の「画面の構成」にある）
// commentTextColor は暗い背景のコメントの文字の色で、Figma のスタイル text/comment にあたる（ナルホド！は種類の色と同じ）
export const EXCLAMATION_KINDS = [
  { id: "wa", name: "ワァ！", color: "#ff2d42", commentTextColor: "#ff596a" },
  { id: "atsui", name: "アツイ！", color: "#ff6200", commentTextColor: "#ff6d12" },
  { id: "omoshiroi", name: "オモシロイ！", color: "#ffae17", commentTextColor: "#ffb325" },
  { id: "naruhodo", name: "ナルホド！", color: "#67dd30", commentTextColor: "#67dd30" },
  { id: "naichau", name: "ナイチャウ！", color: "#1b9cf2", commentTextColor: "#43a6e7" },
  { id: "kininaru", name: "キニナル！", color: "#cb6be9", commentTextColor: "#d283e9" },
] as const;

export type ExclamationKind = (typeof EXCLAMATION_KINDS)[number];
export type ExclamationKindId = ExclamationKind["id"];

export const EXCLAMATION_KIND_IDS = EXCLAMATION_KINDS.map((kind) => kind.id);

export function getExclamationKind(id: ExclamationKindId): ExclamationKind {
  return EXCLAMATION_KINDS.find((kind) => kind.id === id)!;
}
