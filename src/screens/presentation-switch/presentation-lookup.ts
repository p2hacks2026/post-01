export type PresentationLookup<T> =
  | { status: "loading" }
  | { status: "not_found" }
  | { status: "failed" }
  | { status: "found"; presentation: T };

export type LoadResult<T> = { ok: true; presentation: T | null } | { ok: false };

// 見つかったあとの引き直しで見つからないときと失敗したときは、前の発表を出し続ける
export function lookupAfterLoad<T>(
  previous: PresentationLookup<T>,
  result: LoadResult<T>,
): PresentationLookup<T> {
  if (result.ok && result.presentation !== null) {
    return { status: "found", presentation: result.presentation };
  }
  if (previous.status === "found") return previous;
  return result.ok ? { status: "not_found" } : { status: "failed" };
}

// 見つかったあとの引き直しで、新しい発表を得られなかったか
export function reloadFailedAfterLoad<T>(
  previous: PresentationLookup<T>,
  result: LoadResult<T>,
): boolean {
  return previous.status === "found" && !(result.ok && result.presentation !== null);
}
