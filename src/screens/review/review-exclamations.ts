import type { Exclamation } from "@shared/exclamation";
import {
  EXCLAMATION_KIND_IDS,
  type ExclamationKind,
  type ExclamationKindId,
} from "@shared/exclamation-kinds";
import type { Slide } from "@shared/presentation";
import type { ReviewSlide } from "./ReviewScreen";
import { KINDS_IN_DISPLAY_ORDER } from "./kinds";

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

// 「！」の一覧に出すのは、文章のある「！」だけ。空白だけの文章は、サーバーが受け取るときに null にしている
export function exclamationsWithText(
  exclamations: readonly Exclamation[],
): (Exclamation & { text: string })[] {
  return exclamations.filter((item): item is Exclamation & { text: string } => item.text !== null);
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

// 見出しの行に出す、一覧から外した文章のない「！」の数。数が0の種類は入れず、「！の個数」と同じ順に並べる
export function textlessCountsByKind(
  exclamations: readonly Exclamation[],
): { kind: ExclamationKind; count: number }[] {
  const counts = countByKind(exclamations.filter((item) => item.text === null));
  return KINDS_IN_DISPLAY_ORDER.filter((kind) => counts[kind.id] > 0).map((kind) => ({
    kind,
    count: counts[kind.id],
  }));
}
