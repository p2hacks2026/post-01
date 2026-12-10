import { expect, test } from "vitest";
import { lookupAfterLoad } from "./presentation-lookup";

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
