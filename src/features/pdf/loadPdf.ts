import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist";
import { canvasToWebp } from "./canvasToWebp";
import { type PdfFileRejection, validatePdfFile } from "./validatePdfFile";

GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

// vite.config.ts が pdfjs-dist からコピーして配信する
const PDFJS_ASSETS = "/pdfjs/";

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
  let data: ArrayBuffer;
  try {
    const rejection = await validatePdfFile(file);
    if (rejection) return { ok: false, reason: rejection };
    data = await file.arrayBuffer();
  } catch {
    // 選んだあとに移動や削除をされたファイルは、読み取りで例外になる
    return { ok: false, reason: "unreadable" };
  }
  if (!(await canExportWebp())) return { ok: false, reason: "webp-unsupported" };
  // 渡さないと、フォントを埋め込んでいない日本語と JPEG 2000 の画像が、エラーにならずに欠ける
  const task = getDocument({
    data,
    cMapUrl: `${PDFJS_ASSETS}cmaps/`,
    iccUrl: `${PDFJS_ASSETS}iccs/`,
    standardFontDataUrl: `${PDFJS_ASSETS}standard_fonts/`,
    wasmUrl: `${PDFJS_ASSETS}wasm/`,
  });
  try {
    return { ok: true, pdf: await task.promise };
  } catch {
    // 読み込みに失敗しても、PDF.js はワーカーを閉じない
    await task.destroy();
    return { ok: false, reason: "unreadable" };
  }
}
