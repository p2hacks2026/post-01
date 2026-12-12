import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import { describe, expect, test } from "vitest";
import {
  countByKind,
  exclamationsWithText,
  groupBySlide,
  textlessCountsByKind,
} from "./review-exclamations";

let nextId = 0;
function exclamation(slideNumber: number, kind: ExclamationKindId = "wa"): Exclamation {
  nextId += 1;
  return {
    id: String(nextId),
    slideNumber,
    position: { x: 0.5, y: 0.5 },
    kind,
    text: null,
    username: null,
    sentAt: nextId,
  };
}

function slide(n: number) {
  return { thumbnailUrl: `thumbnail-${n}.webp`, imageUrl: `image-${n}.webp` };
}

describe("groupBySlide", () => {
  test("「！」をスライド番号ごとに、渡された順のまま分ける", () => {
    const first = exclamation(2);
    const second = exclamation(1);
    const third = exclamation(2);

    const grouped = groupBySlide([slide(1), slide(2)], [first, second, third], []);

    expect(grouped.map((s) => s.exclamations.map(({ id }) => id))).toEqual([
      [second.id],
      [first.id, third.id],
    ]);
  });

  test("「！」が1件もないスライドにも空の一覧を作る", () => {
    const grouped = groupBySlide([slide(1), slide(2), slide(3)], [exclamation(2)], []);

    expect(grouped.map((s) => s.exclamations.length)).toEqual([0, 1, 0]);
  });

  test("「！」ごとに付いたリアクションの件数を添え、付いていない「！」は空にする", () => {
    const withReactions = exclamation(1);
    const without = exclamation(1);

    const [grouped] = groupBySlide(
      [slide(1)],
      [withReactions, without],
      [{ exclamationId: withReactions.id, counts: { wa: 2, naruhodo: 1 } }],
    );

    expect(grouped?.exclamations).toEqual([
      { ...withReactions, reactionCounts: { wa: 2, naruhodo: 1 } },
      { ...without, reactionCounts: {} },
    ]);
  });

  test("スライドの画像の URL だけを残し、台本は渡さない", () => {
    const presenterSlide = { ...slide(1), script: "台本" };
    const [grouped] = groupBySlide([presenterSlide], [], []);

    expect(grouped).toEqual({ ...slide(1), exclamations: [] });
  });
});

describe("countByKind", () => {
  test("種類ごとに数え、1件もない種類は0にする", () => {
    const counts = countByKind([
      exclamation(1, "wa"),
      exclamation(2, "atsui"),
      exclamation(1, "wa"),
    ]);

    expect(counts).toEqual({
      wa: 2,
      atsui: 1,
      naichau: 0,
      naruhodo: 0,
      omoshiroi: 0,
      kininaru: 0,
    });
  });
});

describe("exclamationsWithText", () => {
  test("文章のない「！」を外し、文章のある「！」を渡された順のまま返す", () => {
    const first = { ...exclamation(1), text: "おもしろい" };
    const textless = exclamation(1);
    const second = { ...exclamation(1), text: "なるほど" };

    expect(exclamationsWithText([first, textless, second])).toEqual([first, second]);
  });
});

describe("textlessCountsByKind", () => {
  test("文章のない「！」だけを種類ごとに数え、0の種類を外して「！の個数」の順に並べる", () => {
    const counts = textlessCountsByKind([
      exclamation(1, "naichau"),
      exclamation(1, "wa"),
      { ...exclamation(1, "atsui"), text: "あつい" },
      exclamation(1, "naichau"),
    ]);

    expect(counts.map(({ kind, count }) => [kind.id, count])).toEqual([
      ["wa", 1],
      ["naichau", 2],
    ]);
  });

  test("文章のない「！」がなければ空にする", () => {
    expect(textlessCountsByKind([{ ...exclamation(1), text: "なるほど" }])).toEqual([]);
  });
});
