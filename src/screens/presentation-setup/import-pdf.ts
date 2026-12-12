import type { PDFDocumentProxy } from "pdfjs-dist";
import { client } from "../../api";
import { loadPdf } from "../../features/pdf/loadPdf";
import {
  DISPLAY_LONG_SIDE,
  renderPageImage,
  THUMBNAIL_LONG_SIDE,
} from "../../features/pdf/renderPageImage";
import type { ImportProgress } from "./import-progress";
import type { ImportError } from "./PdfDropZone";

const UPLOAD_CONCURRENCY = 6;

export type SlidePage = { thumbnail: File; image: File };

type Rendering = {
  renderedCount: number;
  pageCount: number;
  // 画像は描き終えると届き、描けないと null になる
  unsent: Map<number, Promise<SlidePage | null>>;
};

export type SlideUpload = { presenterToken: string; filename: string; rendering: Rendering };

function currentProgress(rendering: Rendering): ImportProgress {
  return {
    total: rendering.pageCount,
    rendered: rendering.renderedCount,
    uploaded: rendering.pageCount - rendering.unsent.size,
  };
}

async function renderSlidePage(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  signal: AbortSignal,
): Promise<SlidePage> {
  signal.throwIfAborted();
  const thumbnail = await renderPageImage(pdf, pageNumber, THUMBNAIL_LONG_SIDE);
  signal.throwIfAborted();
  const image = await renderPageImage(pdf, pageNumber, DISPLAY_LONG_SIDE);
  signal.throwIfAborted();
  return {
    thumbnail: new File([thumbnail], "thumbnail.webp", { type: thumbnail.type }),
    image: new File([image], "image.webp", { type: image.type }),
  };
}

function renderSlidePages(
  pdf: PDFDocumentProxy,
  rendering: Rendering,
  signal: AbortSignal,
  onPage: (page: SlidePage) => void,
  onProgress: (progress: ImportProgress) => void,
) {
  let previous: Promise<unknown> = Promise.resolve();
  for (let pageNumber = rendering.renderedCount + 1; pageNumber <= pdf.numPages; pageNumber++) {
    // 前のページに続けて描くので、描けないページより後も null になる
    const page = previous.then(async () => {
      const drawn = await renderSlidePage(pdf, pageNumber, signal);
      signal.throwIfAborted();
      rendering.renderedCount = pageNumber;
      onPage(drawn);
      onProgress(currentProgress(rendering));
      return drawn;
    });
    rendering.unsent.set(
      pageNumber,
      page.catch(() => null),
    );
    previous = page;
  }
  onProgress(currentProgress(rendering));
  void previous.catch(() => null).then(() => pdf.loadingTask.destroy());
}

type PrepareResult = { ok: true; upload: SlideUpload } | { ok: false; reason: ImportError };

// send は PDF を送るルートを呼び、成功したら発表者用トークンを返す。PDF の扱えなさは 413 と 415 で受け取る
async function prepareSlides(
  file: File,
  signal: AbortSignal,
  onPage: (page: SlidePage) => void,
  onProgress: (progress: ImportProgress) => void,
  send: (
    query: { filename: string; pageCount: string },
    init: RequestInit,
  ) => Promise<{ status: number; presenterToken?: string }>,
): Promise<PrepareResult> {
  const loaded = await loadPdf(file);
  if (!loaded.ok) {
    switch (loaded.reason) {
      case "webp-unsupported":
        return { ok: false, reason: "unsupported-browser" };
      case "unreadable":
        return { ok: false, reason: "failed" };
      default:
        return { ok: false, reason: loaded.reason };
    }
  }
  if (signal.aborted) {
    void loaded.pdf.loadingTask.destroy();
    signal.throwIfAborted();
  }

  const query = { filename: file.name, pageCount: String(loaded.pdf.numPages) };
  const notAccepted = new AbortController();
  const rendering: Rendering = {
    renderedCount: 0,
    pageCount: loaded.pdf.numPages,
    unsent: new Map(),
  };
  renderSlidePages(
    loaded.pdf,
    rendering,
    AbortSignal.any([signal, notAccepted.signal]),
    onPage,
    onProgress,
  );
  let sent: Awaited<ReturnType<typeof send>> | undefined;
  try {
    sent = await send(query, { body: file, signal });
  } finally {
    if (sent?.presenterToken === undefined) notAccepted.abort();
  }
  if (sent.status === 413) return { ok: false, reason: "too-large" };
  if (sent.status === 415) return { ok: false, reason: "not-pdf" };
  if (sent.presenterToken === undefined) return { ok: false, reason: "failed" };
  return {
    ok: true,
    upload: { presenterToken: sent.presenterToken, filename: file.name, rendering },
  };
}

export function preparePresentation(
  file: File,
  signal: AbortSignal,
  onPage: (page: SlidePage) => void,
  onProgress: (progress: ImportProgress) => void,
): Promise<PrepareResult> {
  return prepareSlides(file, signal, onPage, onProgress, async (query, init) => {
    const created = await client.api.presentations.$post({ query }, { init });
    if (created.status !== 201) return { status: created.status };
    return { status: created.status, presenterToken: (await created.json()).presenterToken };
  });
}

// PDF は送り直さず、前の取り込みで送れていないページだけを残す
export async function prepareRetry(
  upload: SlideUpload,
  file: File,
  signal: AbortSignal,
  onPage: (page: SlidePage) => void,
  onProgress: (progress: ImportProgress) => void,
): Promise<PrepareResult> {
  if (upload.rendering.renderedCount < upload.rendering.pageCount) {
    const loaded = await loadPdf(file);
    if (!loaded.ok) return { ok: false, reason: "failed" };
    if (signal.aborted) {
      void loaded.pdf.loadingTask.destroy();
      signal.throwIfAborted();
    }
    renderSlidePages(loaded.pdf, upload.rendering, signal, onPage, onProgress);
  } else {
    onProgress(currentProgress(upload.rendering));
  }
  return { ok: true, upload };
}

// 画像を送って完了するまでは、発表を引くと差し替える前のスライドが返る
export function prepareReplacement(
  presenterToken: string,
  file: File,
  signal: AbortSignal,
  onPage: (page: SlidePage) => void,
  onProgress: (progress: ImportProgress) => void,
): Promise<PrepareResult> {
  return prepareSlides(file, signal, onPage, onProgress, async (query, init) => {
    const replaced = await client.api.presenter[":presenterToken"].pdf.$put(
      { param: { presenterToken }, query },
      { init },
    );
    return replaced.status === 204
      ? { status: replaced.status, presenterToken }
      : { status: replaced.status };
  });
}

export async function uploadSlides(
  upload: SlideUpload,
  signal: AbortSignal,
  onProgress: (progress: ImportProgress) => void,
): Promise<{ ok: true } | { ok: false; reason: ImportError }> {
  const presenter = client.api.presenter[":presenterToken"];
  const slides = presenter.slides[":slideNumber"];
  const failed = new AbortController();
  const sending = AbortSignal.any([signal, failed.signal]);
  // 1つの反復子を分け合い、手の空いたものが次のページを送る
  const queue = upload.rendering.unsent.entries();
  const sendFromQueue = async () => {
    for (const [slideNumber, rendering] of queue) {
      const form = await rendering;
      sending.throwIfAborted();
      if (!form) return false;
      const response = await slides.images.$put(
        {
          param: { presenterToken: upload.presenterToken, slideNumber: String(slideNumber) },
          form,
        },
        { init: { signal: sending } },
      );
      if (response.status !== 204) throw new Error("Slide upload failed");
      upload.rendering.unsent.delete(slideNumber);
      if (!sending.aborted) onProgress(currentProgress(upload.rendering));
    }
    return true;
  };
  const rendered = await Promise.all(
    Array.from({ length: UPLOAD_CONCURRENCY }, sendFromQueue),
  ).catch((error: unknown) => {
    failed.abort();
    throw error;
  });
  if (rendered.includes(false)) return { ok: false, reason: "failed" };

  // 完了は何度送っても同じ結果になるので、通信の失敗は再試行に回す。
  // 409 は R2 に画像がそろっていないこと、404 は発表を引けないことを表し、再試行しても変わらない。
  const completed = await presenter.slides.complete.$post(
    { param: { presenterToken: upload.presenterToken } },
    { init: { signal } },
  );
  if (completed.status === 409 || completed.status === 404) return { ok: false, reason: "failed" };
  if (completed.status !== 204) throw new Error("Slide completion failed");
  return { ok: true };
}
