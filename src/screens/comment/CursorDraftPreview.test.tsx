import { getExclamationKind } from "@shared/exclamation-kinds";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { CursorDraftPreview } from "./CursorDraftPreview";

test("文字があるとき translate3d と will-change: transform で半透明のキャラクター・点・文章を出す", () => {
  const html = renderToStaticMarkup(
    <CursorDraftPreview position={{ x: 0.5, y: 0.45 }} kindId="wa" text="コメントコメント" />,
  );
  expect(html).toContain("pointer-events-none");
  expect(html).toContain("left:0;top:0");
  expect(html).toContain("transform:translate3d(50%, 45%, 0)");
  expect(html).toContain("will-change:transform");
  expect(html).toContain("opacity-50");
  expect(html).toContain("opacity-60");
  expect(html).toContain(getExclamationKind("wa").color);
  expect(html).toContain("コメントコメント");
});

test("文字が空のときもキャラクターと点のゴーストを出し、文章枠は出さない", () => {
  const html = renderToStaticMarkup(
    <CursorDraftPreview position={{ x: 0.3, y: 0.6 }} kindId="naruhodo" text="" />,
  );
  expect(html).toContain("transform:translate3d(30%, 60%, 0)");
  expect(html).toContain("will-change:transform");
  expect(html).toContain("<img");
  expect(html).toContain(getExclamationKind("naruhodo").color);
  expect(html).not.toContain("<p");
});
