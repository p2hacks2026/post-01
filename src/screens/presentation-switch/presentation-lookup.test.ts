import { expect, test } from "vitest";
import { loadedOnReload, lookupAfterLoad, reloadFailedAfterLoad } from "./presentation-lookup";

const loading = { status: "loading" } as const;
const found = { status: "found", presentation: "前の発表" } as const;

test("初めて引いたときは、見つかった、見つからない、失敗の3つに分かれる", () => {
  expect(lookupAfterLoad(loading, { ok: true, presentation: "発表" })).toEqual({
    status: "found",
    presentation: "発表",
  });
  expect(lookupAfterLoad(loading, { ok: true, presentation: null })).toEqual({
    status: "not_found",
  });
  expect(lookupAfterLoad(loading, { ok: false })).toEqual({ status: "failed" });
});

test("見つかったあとに引き直すと、新しい発表に替わる", () => {
  expect(lookupAfterLoad(found, { ok: true, presentation: "新しい発表" })).toEqual({
    status: "found",
    presentation: "新しい発表",
  });
});

test("見つかったあとの引き直しで見つからないときと失敗したときは、前の発表のままにする", () => {
  expect(lookupAfterLoad(found, { ok: true, presentation: null })).toBe(found);
  expect(lookupAfterLoad(found, { ok: false })).toBe(found);
});

test("見つかったあとの引き直しで新しい発表を得られなかったときだけ、引き直しの失敗とする", () => {
  expect(reloadFailedAfterLoad(found, { ok: false })).toBe(true);
  expect(reloadFailedAfterLoad(found, { ok: true, presentation: null })).toBe(true);
  expect(reloadFailedAfterLoad(found, { ok: true, presentation: "新しい発表" })).toBe(false);
});

test("初めて引いたときの失敗は、引き直しの失敗にしない", () => {
  expect(reloadFailedAfterLoad(loading, { ok: false })).toBe(false);
  expect(reloadFailedAfterLoad(loading, { ok: true, presentation: null })).toBe(false);
});

test("引き直しを始めると、前の引き直しの失敗を消し、発表はそのまま残す", () => {
  const failed = { key: "発表", lookup: found, reloadFailed: true };
  expect(loadedOnReload(failed)).toEqual({ key: "発表", lookup: found, reloadFailed: false });
  const ok = { key: "発表", lookup: found, reloadFailed: false };
  expect(loadedOnReload(ok)).toBe(ok);
  expect(loadedOnReload(null)).toBeNull();
});
