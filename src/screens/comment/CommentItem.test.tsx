import type { Exclamation } from "@shared/exclamation";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { CommentItem } from "./CommentItem";

const baseExclamation: Exclamation & { text: string } = {
  id: "c1",
  slideNumber: 2,
  position: { x: 0.5, y: 0.5 },
  kind: "wa",
  text: "コメントコメント",
  username: "test1",
  sentAt: new Date(2026, 11, 12, 10, 23).getTime(),
};

test("slideTag があるとき「スライド N」のタグを時刻の横に出す", () => {
  const html = renderToStaticMarkup(
    <CommentItem exclamation={baseExclamation} slideTag="スライド 2" />,
  );
  expect(html).toContain("test1");
  expect(html).toContain("10:23");
  expect(html).toContain("スライド 2");
  expect(html).toContain("コメントコメント");
});

test("slideTag が null または未指定のときスライドタグを出さない", () => {
  const htmlNull = renderToStaticMarkup(
    <CommentItem exclamation={baseExclamation} slideTag={null} />,
  );
  expect(htmlNull).not.toContain("スライド ");

  const htmlOmitted = renderToStaticMarkup(<CommentItem exclamation={baseExclamation} />);
  expect(htmlOmitted).not.toContain("スライド ");
});
