import { type LoadPdfResult, loadPdf } from "../../features/pdf/loadPdf";
import { renderSlideImages } from "../../features/pdf/renderSlideImages";
import type { ImportError } from "./PdfDropZone";
import { createPresentation, putSlideImages } from "./presenterApi";

const LOAD_ERRORS: Record<Extract<LoadPdfResult, { ok: false }>["reason"], ImportError> = {
  "not-pdf": "not-pdf",
  "too-large": "too-large",
  "webp-unsupported": "unsupported-browser",
  unreadable: "failed",
};

export type ImportPdfResult =
  | { ok: true; presenterToken: string }
  | { ok: false; reason: ImportError };

// 全ページの画像を作り終えてから発表を作る。signal が中断されると発表を作らずに失敗を返すので、呼んだ側が結果を捨てる
export async function importPdf(file: File, signal: AbortSignal): Promise<ImportPdfResult> {
  let loaded: LoadPdfResult;
  try {
    loaded = await loadPdf(file);
  } catch {
    return { ok: false, reason: "failed" };
  }
  if (!loaded.ok) return { ok: false, reason: LOAD_ERRORS[loaded.reason] };
  try {
    const images = await renderSlideImages(loaded.pdf, signal);
    signal.throwIfAborted();
    const { presenterToken } = await createPresentation(file);
    for (const [index, slideImages] of images.entries()) {
      await putSlideImages(presenterToken, index + 1, slideImages);
    }
    return { ok: true, presenterToken };
  } catch {
    return { ok: false, reason: "failed" };
  } finally {
    await loaded.pdf.loadingTask.destroy();
  }
}
