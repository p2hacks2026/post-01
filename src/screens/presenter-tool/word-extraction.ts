import type { Exclamation, ExclamationWords } from "@shared/exclamation";

// 言葉の取り出しを待つ waitUntil の上限（ADR 094）に合わせる
export const WORD_EXTRACTION_TIMEOUT_MS = 30_000;

export type ExtractionDeadlines = ReadonlyMap<string, number>;

// WebSocket で届いた「！」は端末の時計で期限を決め、サーバーとの時計のずれに影響されないようにする
export function addReceivedDeadlines(
  current: ExtractionDeadlines,
  exclamations: readonly Exclamation[],
  now: number,
): ExtractionDeadlines {
  let next: Map<string, number> | null = null;
  for (const exclamation of exclamations) {
    if (!exclamation.text?.trim() || current.has(exclamation.id)) continue;
    next ??= new Map(current);
    next.set(exclamation.id, now + WORD_EXTRACTION_TIMEOUT_MS);
  }
  return next ?? current;
}

// 一覧で取った「！」は送信時刻から期限を決め、端末の時計が遅れていても上限を超えないようにする
export function addLoadedDeadlines(
  current: ExtractionDeadlines,
  exclamations: readonly Exclamation[],
  now: number,
): ExtractionDeadlines {
  let next: Map<string, number> | null = null;
  for (const exclamation of exclamations) {
    if (!exclamation.text?.trim() || current.has(exclamation.id)) continue;
    const expiresAt = Math.min(exclamation.sentAt, now) + WORD_EXTRACTION_TIMEOUT_MS;
    if (expiresAt <= now) continue;
    next ??= new Map(current);
    next.set(exclamation.id, expiresAt);
  }
  return next ?? current;
}

// 言葉を待っている「！」が残っている間、最後に期限が来る時刻を返す
export function wordExtractionDeadline(
  exclamations: readonly Exclamation[],
  exclamationWords: readonly ExclamationWords[],
  deadlines: ExtractionDeadlines,
  now: number,
): number | null {
  const arrived = new Set(exclamationWords.map((item) => item.exclamationId));
  let latest: number | null = null;
  for (const exclamation of exclamations) {
    if (!exclamation.text?.trim() || arrived.has(exclamation.id)) continue;
    const expiresAt = deadlines.get(exclamation.id);
    if (expiresAt === undefined || expiresAt <= now) continue;
    if (latest === null || expiresAt > latest) latest = expiresAt;
  }
  return latest;
}
