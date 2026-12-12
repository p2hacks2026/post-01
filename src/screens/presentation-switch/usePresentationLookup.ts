import { useCallback, useEffect, useMemo, useState } from "react";
import {
  type LoadedLookup,
  loadedOnReload,
  type LoadResult,
  lookupAfterLoad,
  type PresentationLookup,
  reloadFailedAfterLoad,
} from "./presentation-lookup";

export type { PresentationLookup } from "./presentation-lookup";

// load は発表が見つからないとき null を返し、それ以外の失敗では例外を投げる
// reload で引き直している間も前の値を返し、あとから始めた引き直しの応答だけを使う
// reloadFailed は、最後の引き直しで新しい発表を得られなかったときに true になり、次に引き直すと false に戻る
export function usePresentationLookup<T>(
  key: string,
  load: (key: string) => Promise<T | null>,
  // 渡すと、引き終えるまでこの発表を返す
  initial?: T,
): PresentationLookup<T> & { reload: () => void; reloadFailed: boolean } {
  const [loaded, setLoaded] = useState<LoadedLookup<T> | null>(() =>
    initial === undefined
      ? null
      : { key, lookup: { status: "found", presentation: initial }, reloadFailed: false },
  );
  const [reloadCount, setReloadCount] = useState(0);
  const reload = useCallback(() => {
    setLoaded((previous) => loadedOnReload(previous));
    setReloadCount((count) => count + 1);
  }, []);

  useEffect(() => {
    let ignore = false;
    const settle = (result: LoadResult<T>) => {
      if (ignore) return;
      setLoaded((previous) => {
        const lookup: PresentationLookup<T> =
          previous?.key === key ? previous.lookup : { status: "loading" };
        return {
          key,
          lookup: lookupAfterLoad(lookup, result),
          reloadFailed: reloadFailedAfterLoad(lookup, result),
        };
      });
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
  const current = loaded?.key === key ? loaded : null;
  const lookup = current?.lookup ?? null;
  const reloadFailed = current?.reloadFailed ?? false;
  return useMemo(
    () => ({ ...(lookup ?? { status: "loading" as const }), reload, reloadFailed }),
    [lookup, reload, reloadFailed],
  );
}
