import type { SlidePage } from "./import-pdf";
import type { ImportProgress } from "./import-progress";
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
    showProgress: (progress: ImportProgress) => void;
    reload: () => Promise<void>;
    // 描いたページを捨てて、差し替える前のスライドに戻す
    restore: () => Promise<void>;
    notify: (message: string) => void;
  },
) {
  const finished = new AbortController();
  const running = AbortSignal.any([signal, finished.signal]);
  const notifyProgress = (progress: ImportProgress) => {
    if (!running.aborted) screen.showProgress(progress);
  };
  let failure: ImportError | undefined;
  try {
    const { prepareReplacement, uploadSlides } = await import("./import-pdf");
    const prepared = await prepareReplacement(
      presenterToken,
      file,
      running,
      screen.addPage,
      notifyProgress,
    );
    const uploaded = prepared.ok
      ? await uploadSlides(prepared.upload, running, notifyProgress)
      : prepared;
    if (!uploaded.ok) failure = uploaded.reason;
  } catch {
    failure = "failed";
  }
  // 残った描画と送信が画面を変えないように、画面を戻す前に止める
  finished.abort();
  if (signal.aborted) return;
  if (!failure) return screen.reload();
  await screen.restore();
  if (!signal.aborted) screen.notify(replaceErrorMessage(failure));
}
