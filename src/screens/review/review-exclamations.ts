import type { Exclamation, ExclamationReactions, ReactionCounts } from "@shared/exclamation";
import {
  EXCLAMATION_KIND_IDS,
  EXCLAMATION_KINDS,
  type ExclamationKind,
  type ExclamationKindId,
} from "@shared/exclamation-kinds";
import type { Slide } from "@shared/presentation";
import type { ReviewExclamation, ReviewSlide } from "./ReviewScreen";

// スライドごとに、渡された順のまま「！」を分ける。「！」のないスライドは空の一覧になる。
// 「！」ごとに、付いたリアクションの件数を添える。リアクションのない「！」は空の件数になる
export function groupBySlide(
  slides: readonly Slide[],
  exclamations: readonly Exclamation[],
  reactions: readonly ExclamationReactions[],
): ReviewSlide[] {
  const countsById = new Map<string, ReactionCounts>(
    reactions.map(({ exclamationId, counts }) => [exclamationId, counts]),
  );
  const grouped = slides.map(({ thumbnailUrl, imageUrl }) => ({
    thumbnailUrl,
    imageUrl,
    exclamations: [] as ReviewExclamation[],
  }));
  for (const exclamation of exclamations) {
    grouped[exclamation.slideNumber - 1]?.exclamations.push({
      ...exclamation,
      reactionCounts: countsById.get(exclamation.id) ?? {},
    });
  }
  return grouped;
}

// 「！」の一覧に出すのは、文章のある「！」だけ。空白だけの文章は、サーバーが受け取るときに null にしている
export function exclamationsWithText<T extends Exclamation>(
  exclamations: readonly T[],
): (T & { text: string })[] {
  return exclamations.filter((item): item is T & { text: string } => item.text !== null);
}

export function countByKind(
  exclamations: readonly Exclamation[],
): Record<ExclamationKindId, number> {
  const counts = Object.fromEntries(EXCLAMATION_KIND_IDS.map((id) => [id, 0])) as Record<
    ExclamationKindId,
    number
  >;
  for (const { kind } of exclamations) counts[kind] += 1;
  return counts;
}

// 見出しの行に出す、一覧から外した文章のない「！」の数。数が0の種類は入れず、種類の定義の順に並べる
export function textlessCountsByKind(
  exclamations: readonly Exclamation[],
): { kind: ExclamationKind; count: number }[] {
  const counts = countByKind(exclamations.filter((item) => item.text === null));
  return EXCLAMATION_KINDS.filter((kind) => counts[kind.id] > 0).map((kind) => ({
    kind,
    count: counts[kind.id],
  }));
}
