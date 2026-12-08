// PR #109 の shared/exclamation-kinds.ts の写し。PR #109 がマージされたら、このファイルを消し、import 先を @shared/exclamation-kinds に替える
// 種類の数、名前、色は未決で、仮の3種類を入れている
export const EXCLAMATION_KINDS = [
  { id: "wa", name: "ワァ！", color: "#ff2d42" },
  { id: "atsui", name: "アツイ！", color: "#ff6200" },
  { id: "naichau", name: "ナイチャウ！", color: "#1b9cf2" },
] as const;

export type ExclamationKind = (typeof EXCLAMATION_KINDS)[number];
export type ExclamationKindId = ExclamationKind["id"];
