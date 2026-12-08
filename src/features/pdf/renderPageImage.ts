import type { PDFDocumentProxy } from "pdfjs-dist";
import { canvasToWebp } from "./canvasToWebp";

export const THUMBNAIL_LONG_SIDE = 320;
export const DISPLAY_LONG_SIDE = 1920;

// pdf は loadPdf が返したものを渡す。loadPdf が WebP を書き出せることを確かめているので、返る Blob は WebP になる
// 描画に失敗したときは例外を投げる。PDF.js が使う機能のない古いブラウザーでも例外になるので、呼んだ側が捕まえる
export async function renderPageImage(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  longSide: number,
): Promise<Blob> {
  const page = await pdf.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: longSide / Math.max(base.width, base.height) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvas, viewport }).promise;
  // 全ページを続けて画像にするので、ページごとに pdf.js が持つ描画用のデータを手放す
  page.cleanup();
  return canvasToWebp(canvas);
}
