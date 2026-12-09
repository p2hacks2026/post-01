import { client } from "../../api";
import { loadPdf } from "../../features/pdf/loadPdf";
import {
  DISPLAY_LONG_SIDE,
  renderPageImage,
  THUMBNAIL_LONG_SIDE,
} from "../../features/pdf/renderPageImage";
import type { ImportError } from "./PdfDropZone";

export type SlideUpload = {
  presenterToken: string;
  pages: { thumbnail: File; image: File }[];
  nextPageIndex: number;
};

export async function preparePresentation(
  file: File,
  signal: AbortSignal,
): Promise<{ ok: true; upload: SlideUpload } | { ok: false; reason: ImportError }> {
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

  // 途中のページが描けない PDF でも、発表の行や元の PDF をサーバーに残さない。
  const pages: SlideUpload["pages"] = [];
  const { pdf } = loaded;
  try {
    for (let page = 1; page <= pdf.numPages; page++) {
      signal.throwIfAborted();
      const thumbnail = await renderPageImage(pdf, page, THUMBNAIL_LONG_SIDE);
      const image = await renderPageImage(pdf, page, DISPLAY_LONG_SIDE);
      if (thumbnail.type !== "image/webp" || image.type !== "image/webp") {
        return { ok: false, reason: "unsupported-browser" };
      }
      pages.push({
        thumbnail: new File([thumbnail], "thumbnail.webp", { type: thumbnail.type }),
        image: new File([image], "image.webp", { type: image.type }),
      });
    }
  } finally {
    await pdf.loadingTask.destroy();
  }

  const created = await client.api.presentations.$post(
    { query: { filename: file.name, pageCount: String(pages.length) } },
    { init: { body: file, signal } },
  );
  if (created.status === 413) return { ok: false, reason: "too-large" };
  if (created.status === 415) return { ok: false, reason: "not-pdf" };
  if (created.status !== 201) return { ok: false, reason: "failed" };
  const { presenterToken } = await created.json();
  return { ok: true, upload: { presenterToken, pages, nextPageIndex: 0 } };
}

export async function uploadSlides(
  upload: SlideUpload,
  signal: AbortSignal,
): Promise<{ ok: true } | { ok: false; reason: ImportError }> {
  const presenter = client.api.presenter[":presenterToken"];
  const slides = presenter.slides[":slideNumber"];
  // TODO(#85, #143): R2 への画像保存と、画像がそろう前に失敗した発表の扱いを Preview で確かめる。
  for (const form of upload.pages.slice(upload.nextPageIndex)) {
    const response = await slides.images.$put(
      {
        param: {
          presenterToken: upload.presenterToken,
          slideNumber: String(upload.nextPageIndex + 1),
        },
        form,
      },
      { init: { signal } },
    );
    if (response.status !== 204) throw new Error("Slide upload failed");
    upload.nextPageIndex++;
  }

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
