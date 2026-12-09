import {
  EXCLAMATION_KINDS,
  type ExclamationKind,
  type ExclamationKindId,
} from "@shared/exclamation-kinds";

// 振り返り画面の「！の個数」とスライドの一覧は、定義の順ではなく Figma の振り返り画面のフレームの順に並べる。
// Record にしているので、定義に種類を足して並び順に足し忘れると型チェックが失敗する
const DISPLAY_ORDER: Record<ExclamationKindId, number> = {
  wa: 0,
  atsui: 1,
  omoshiroi: 2,
  naruhodo: 3,
  naichau: 4,
  kininaru: 5,
};

export const KINDS_IN_DISPLAY_ORDER = EXCLAMATION_KINDS.toSorted(
  (a, b) => DISPLAY_ORDER[a.id] - DISPLAY_ORDER[b.id],
);

const KINDS_BY_ID = Object.fromEntries(EXCLAMATION_KINDS.map((kind) => [kind.id, kind])) as Record<
  ExclamationKindId,
  ExclamationKind
>;

export function kindOf(id: ExclamationKindId): ExclamationKind {
  return KINDS_BY_ID[id];
}
