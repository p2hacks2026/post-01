import type { ReactionCounts } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKind } from "@shared/exclamation-kinds";

// コメントに付いたリアクションの件数を、種類の定義の順に並べる。0件の種類は入れない
export function orderedReactionCounts(
  counts: ReactionCounts,
): { kind: ExclamationKind; count: number }[] {
  return EXCLAMATION_KINDS.flatMap((kind) => {
    const count = counts[kind.id] ?? 0;
    return count > 0 ? [{ kind, count }] : [];
  });
}
