import type { PDFDocumentProxy } from "pdfjs-dist";
import { DISPLAY_LONG_SIDE, renderPageImage, THUMBNAIL_LONG_SIDE } from "./renderPageImage";

export type SlideImages = { thumbnail: Blob; image: Blob };

// signal が中断されると、次のページに進まずに例外を投げる
export async function renderSlideImages(
  pdf: PDFDocumentProxy,
  signal: AbortSignal,
): Promise<SlideImages[]> {
  const images: SlideImages[] = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    signal.throwIfAborted();
    images.push({
      thumbnail: await renderPageImage(pdf, pageNumber, THUMBNAIL_LONG_SIDE),
      image: await renderPageImage(pdf, pageNumber, DISPLAY_LONG_SIDE),
    });
  }
  return images;
}
