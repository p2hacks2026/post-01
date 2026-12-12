import { useCallback, useEffect, useMemo, useState } from "react";
import { type LoadResult, lookupAfterLoad, type PresentationLookup } from "./presentation-lookup";

export type { PresentationLookup } from "./presentation-lookup";

// load は発表が見つからないとき null を返し、それ以外の失敗では例外を投げる
// reload で引き直している間も前の値を返し、あとから始めた引き直しの応答だけを使う
export function usePresentationLookup<T>(
  key: string,
  load: (key: string) => Promise<T | null>,
  // 渡すと、引き終えるまでこの発表を返す
  initial?: T,
): PresentationLookup<T> & { reload: () => void } {
  const [loaded, setLoaded] = useState<{ key: string; lookup: PresentationLookup<T> } | null>(() =>
    initial === undefined ? null : { key, lookup: { status: "found", presentation: initial } },
  );
  const [reloadCount, setReloadCount] = useState(0);
  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  useEffect(() => {
    let ignore = false;
    const settle = (result: LoadResult<T>) => {
      if (ignore) return;
      setLoaded((previous) => ({
        key,
        lookup: lookupAfterLoad(
          previous?.key === key ? previous.lookup : { status: "loading" },
          result,
        ),
      }));
    };
    load(key).then(
      (presentation) => settle({ ok: true, presentation }),
      () => settle({ ok: false }),
    );
    return () => {
      ignore = true;
    };
  }, [key, load, reloadCount]);

  // 呼び出し元が依存に使えるよう、値が変わらない間は同じオブジェクトを返す
  const lookup = loaded?.key === key ? loaded.lookup : null;
  return useMemo(
    () => ({ ...(lookup ?? { status: "loading" as const }), reload }),
    [lookup, reload],
  );
}
