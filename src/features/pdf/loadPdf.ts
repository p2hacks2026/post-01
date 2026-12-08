import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist";
import { canvasToWebp } from "./canvasToWebp";
import { type PdfFileRejection, validatePdfFile } from "./validatePdfFile";

GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export type LoadPdfResult =
  | { ok: true; pdf: PDFDocumentProxy }
  | { ok: false; reason: PdfFileRejection | "webp-unsupported" | "unreadable" };

async function canExportWebp() {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  return (await canvasToWebp(canvas)).type === "image/webp";
}

// 返した pdf は、使い終わったら呼んだ側が pdf.loadingTask.destroy() で閉じる。ページ数は pdf.numPages で読む
export async function loadPdf(file: File): Promise<LoadPdfResult> {
  const rejection = await validatePdfFile(file);
  if (rejection) return { ok: false, reason: rejection };
  if (!(await canExportWebp())) return { ok: false, reason: "webp-unsupported" };
  try {
    const pdf = await getDocument({ data: await file.arrayBuffer() }).promise;
    return { ok: true, pdf };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}
