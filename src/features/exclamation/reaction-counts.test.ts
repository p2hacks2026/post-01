import { describe, expect, test } from "vitest";
import { orderedReactionCounts } from "./reaction-counts";

describe("orderedReactionCounts", () => {
  test("キーの順によらず、種類の定義の順に並べる", () => {
    const ordered = orderedReactionCounts({ kininaru: 1, omoshiroi: 2, wa: 5 });
    expect(ordered.map(({ kind, count }) => [kind.id, count])).toEqual([
      ["wa", 5],
      ["omoshiroi", 2],
      ["kininaru", 1],
    ]);
  });

  test("0件の種類は入れない", () => {
    expect(orderedReactionCounts({ wa: 0, atsui: 3 }).map(({ kind }) => kind.id)).toEqual([
      "atsui",
    ]);
  });

  test("どの種類もないときは空にする", () => {
    expect(orderedReactionCounts({})).toEqual([]);
  });
});
