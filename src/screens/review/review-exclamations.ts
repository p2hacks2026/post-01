import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KIND_IDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import type { Slide } from "@shared/presentation";
import type { ReviewSlide } from "./ReviewScreen";

// スライドごとに、渡された順のまま「！」を分ける。「！」のないスライドは空の一覧になる
export function groupBySlide(
  slides: readonly Slide[],
  exclamations: readonly Exclamation[],
): ReviewSlide[] {
  const grouped = slides.map(({ thumbnailUrl, imageUrl }) => ({
    thumbnailUrl,
    imageUrl,
    exclamations: [] as Exclamation[],
  }));
  for (const exclamation of exclamations) {
    grouped[exclamation.slideNumber - 1]?.exclamations.push(exclamation);
  }
  return grouped;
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
