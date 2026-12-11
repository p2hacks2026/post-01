import type { SlidePage } from "./import-pdf";
import { IMPORT_ERROR_MESSAGES, type ImportError } from "./PdfDropZone";

function replaceErrorMessage(reason: ImportError) {
  return reason === "failed"
    ? "PDFを差し替えられませんでした。もう一度お試しください"
    : IMPORT_ERROR_MESSAGES[reason];
}

export async function replaceSlides(
  presenterToken: string,
  file: File,
  signal: AbortSignal,
  screen: {
    addPage: (page: SlidePage) => void;
    // 捨てると、画面には発表を引いて得たスライドが出る
    discardPages: () => void;
    notify: (message: string) => void;
    reload: () => Promise<void>;
  },
) {
  // 終わったあとに、残った描画と送信が画面を変えないように止める
  const finished = new AbortController();
  const running = AbortSignal.any([signal, finished.signal]);
  try {
    // PDF.js はファイルが選ばれたときにだけ読み込む
    const { prepareReplacement, uploadSlides } = await import("./import-pdf");
    const prepared = await prepareReplacement(presenterToken, file, running, screen.addPage);
    const uploaded = prepared.ok ? await uploadSlides(prepared.upload, running) : prepared;
    if (uploaded.ok) await screen.reload();
    else screen.notify(replaceErrorMessage(uploaded.reason));
  } catch {
    if (!signal.aborted) screen.notify(replaceErrorMessage("failed"));
  } finally {
    finished.abort();
    screen.discardPages();
  }
}
