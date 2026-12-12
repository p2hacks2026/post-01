import type { SlidePage, SlideUpload } from "./import-pdf";
import type { ImportProgress } from "./import-progress";
import type { ImportError } from "./PdfDropZone";

type OpenError = "names-save-failed" | "open-failed";

type ImportingScreen = {
  addPage: (page: SlidePage) => void;
  discardPages: () => void;
  showImporting: () => void;
  showProgress: (progress: ImportProgress) => void;
  showError: (error: ImportError) => void;
  open: (upload: SlideUpload, signal: AbortSignal) => Promise<OpenError | undefined>;
};

export class SlideImport {
  private current: AbortController | null = null;
  private retry: { file: File; upload: SlideUpload; completed: boolean } | null = null;

  async run(file: File | undefined, screen: ImportingScreen) {
    if (file) {
      this.stop();
      this.retry = null;
      screen.discardPages();
    } else if (this.current || !this.retry) {
      return;
    }
    const source = file ?? this.retry?.file;
    if (!source) return;
    const running = new AbortController();
    const { signal } = running;
    this.current = running;
    screen.showImporting();
    let upload = this.retry?.upload;
    let completed = this.retry?.completed ?? false;
    let error: ImportError | undefined;
    const notifyProgress = (progress: ImportProgress) => {
      if (!signal.aborted) screen.showProgress(progress);
    };
    try {
      if (!completed) {
        const { preparePresentation, prepareRetry, uploadSlides } = await import("./import-pdf");
        signal.throwIfAborted();
        const prepared = upload
          ? await prepareRetry(upload, source, signal, screen.addPage, notifyProgress)
          : await preparePresentation(source, signal, screen.addPage, notifyProgress);
        if (prepared.ok) {
          upload = prepared.upload;
          const result = await uploadSlides(upload, signal, notifyProgress);
          completed = result.ok;
          if (!result.ok) error = result.reason;
        } else {
          error = prepared.reason;
        }
      }
      signal.throwIfAborted();
      if (completed && upload) error = await screen.open(upload, signal);
    } catch {
      error = completed ? "open-failed" : upload ? "upload-failed" : "failed";
    }
    if (this.current !== running) return;
    this.stop();
    if (!error) {
      this.retry = null;
      return;
    }
    if (upload && (error === "upload-failed" || completed)) {
      this.retry = { file: source, upload, completed };
    } else {
      this.retry = null;
      screen.discardPages();
    }
    screen.showError(error);
  }

  stop() {
    this.current?.abort();
    this.current = null;
  }
}
