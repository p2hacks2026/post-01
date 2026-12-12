import type { ReviewExclamation } from "./ReviewScreen";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SlideSection } from "./SlideSection";

function exclamation(overrides: Partial<ReviewExclamation>): ReviewExclamation {
  return {
    id: "e1",
    slideNumber: 1,
    position: { x: 0.25, y: 0.5 },
    kind: "wa",
    text: "おもしろい",
    username: "びっくりくん",
    sentAt: 0,
    reactionCounts: {},
    ...overrides,
  };
}

function render(exclamations: ReviewExclamation[], selectedId: string | null = null) {
  return renderToStaticMarkup(
    <SlideSection
      id="slide-1"
      slideNumber={1}
      slideCount={1}
      slide={{ thumbnailUrl: "thumbnail.webp", imageUrl: "image.webp", exclamations }}
      timeOrigin={0}
      selectedId={selectedId}
      onSelectExclamation={() => {}}
    />,
  );
}

test("位置のない「！」は、一覧に送信の順で並び、行はボタンにせず、スライドの上に「○」を出さない", () => {
  const html = render([
    exclamation({ id: "a", text: "前" }),
    exclamation({ id: "b", position: null, text: "位置なし" }),
    exclamation({ id: "c", text: "後" }),
  ]);
  const rows = html.match(/<li>[\s\S]*?<\/li>/g) ?? [];
  expect(rows.map((row) => row.match(/(前|位置なし|後)<\/p>/)?.[1])).toEqual([
    "前",
    "位置なし",
    "後",
  ]);
  expect(rows.map((row) => row.startsWith("<li><button"))).toEqual([true, false, true]);
  expect(rows[1]).not.toContain("aria-pressed");
  // 「○」は left と top でスライドの上の位置に置く
  expect(html.match(/left:/g)).toHaveLength(2);
});

test("位置のない「！」だけのスライドでも、一覧に出し、スライドの上には何も出さない", () => {
  const html = render([exclamation({ id: "b", position: null, text: "位置なし" })], "x");
  expect(html).toContain("位置なし");
  expect(html).not.toContain("<button");
  expect(html).not.toContain("left:");
});
