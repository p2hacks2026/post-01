import { useEffect, useState } from "react";

export type PresentationLookup<T> =
  | { status: "loading" }
  | { status: "not_found" }
  | { status: "failed" }
  | { status: "found"; presentation: T };

// load は発表が見つからないとき null を返し、それ以外の失敗では例外を投げる
export function usePresentationLookup<T>(
  key: string,
  load: (key: string) => Promise<T | null>,
): PresentationLookup<T> {
  const [lookup, setLookup] = useState<PresentationLookup<T>>({ status: "loading" });

  useEffect(() => {
    let ignore = false;
    load(key).then(
      (presentation) => {
        if (ignore) return;
        setLookup(
          presentation === null ? { status: "not_found" } : { status: "found", presentation },
        );
      },
      () => {
        if (!ignore) setLookup({ status: "failed" });
      },
    );
    return () => {
      ignore = true;
    };
  }, [key, load]);

  return lookup;
}
