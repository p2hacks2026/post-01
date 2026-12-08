// #47 が shared/exclamation-kinds.ts に置く「！」の種類の定義の代わり。
// 形は #47 の定義（EXCLAMATION_KINDS と ExclamationKindId）にそろえてある。
// 本物が main に入ったら、このファイルを消し、import を @shared/exclamation-kinds に替える
export const EXCLAMATION_KINDS = [
  { id: "wa", name: "ワァ！", color: "#ff2d42" },
  { id: "atsui", name: "アツイ！", color: "#ff6200" },
  { id: "naichau", name: "ナイチャウ！", color: "#1b9cf2" },
  { id: "omoshiroi", name: "オモシロイ！", color: "#ffae17" },
  { id: "naruhodo", name: "ナルホド！", color: "#67dd30" },
  { id: "kininaru", name: "キニナル！", color: "#cb6be9" },
] as const;

export type ExclamationKind = (typeof EXCLAMATION_KINDS)[number];
export type ExclamationKindId = ExclamationKind["id"];
