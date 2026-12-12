import { getExclamationKind } from "@shared/exclamation-kinds";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { CursorDraftPreview } from "./CursorDraftPreview";

test("カーソル位置に半透明のキャラクター・点・文章を pointer-events-none で出す", () => {
  const html = renderToStaticMarkup(
    <CursorDraftPreview position={{ x: 0.5, y: 0.45 }} kindId="wa" text="コメントコメント" />,
  );
  expect(html).toContain("pointer-events-none");
  expect(html).toContain("left:50%");
  expect(html).toContain("top:45%");
  expect(html).toContain("opacity-50");
  expect(html).toContain("opacity-60");
  expect(html).toContain(getExclamationKind("wa").color);
  expect(html).toContain("コメントコメント");
});
