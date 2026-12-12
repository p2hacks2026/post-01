import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { PdfDropZone } from "./PdfDropZone";

test("総ページ数が分かる前も差し替え中の理由を出し、割合とファイル選択は出さない", () => {
  const html = renderToStaticMarkup(<PdfDropZone variant="below-slide" operation="replacing" />);
  expect(html).toContain("PDF を差し替えています");
  expect(html).toContain("差し替え中は台本を編集できません");
  expect(html).not.toContain('role="progressbar"');
  expect(html).not.toContain('type="file"');
});

test("総ページ数が分かれば、まだ1枚も描いていない取り込みの進み具合も出す", () => {
  const html = renderToStaticMarkup(
    <PdfDropZone
      variant="drop-area"
      operation="importing"
      progress={{ total: 17, rendered: 0, uploaded: 0 }}
    />,
  );
  expect(html).toContain('aria-label="PDF を取り込んでいます"');
  expect(html).toContain('aria-valuenow="0"');
  expect(html).toContain("画像作成 0 / 17 ・ 画像送信 0 / 17");
  expect(html).not.toContain("差し替え中は台本を編集できません");
  expect(html).not.toContain('type="file"');
});
