import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist";
import { type PdfFileRejection, validatePdfFile } from "./validatePdfFile";

GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export type LoadPdfResult =
  | { ok: true; pdf: PDFDocumentProxy }
  | { ok: false; reason: PdfFileRejection | "unreadable" };

// 返した pdf は、使い終わったら呼んだ側が destroy() で閉じる。ページ数は pdf.numPages で読む
export async function loadPdf(file: File): Promise<LoadPdfResult> {
  const rejection = await validatePdfFile(file);
  if (rejection) return { ok: false, reason: rejection };
  try {
    const pdf = await getDocument({ data: await file.arrayBuffer() }).promise;
    return { ok: true, pdf };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}
