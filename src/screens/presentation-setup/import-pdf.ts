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
  filename: string;
  pages: { thumbnail: File; image: File }[];
  nextPageIndex: number;
};

type SlidePages = SlideUpload["pages"];

async function renderSlidePages(
  file: File,
  signal: AbortSignal,
): Promise<{ ok: true; pages: SlidePages } | { ok: false; reason: ImportError }> {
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

  // 途中のページが描けない PDF は、サーバーに送らない。
  const pages: SlidePages = [];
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
  return { ok: true, pages };
}

type PrepareResult = { ok: true; upload: SlideUpload } | { ok: false; reason: ImportError };

// send は PDF を送るルートを呼び、成功したら発表者用トークンを返す。PDF の扱えなさは 413 と 415 で受け取る
async function prepareSlides(
  file: File,
  signal: AbortSignal,
  send: (
    query: { filename: string; pageCount: string },
    init: RequestInit,
  ) => Promise<{ status: number; presenterToken?: string }>,
): Promise<PrepareResult> {
  const rendered = await renderSlidePages(file, signal);
  if (!rendered.ok) return rendered;
  const { pages } = rendered;
  const sent = await send(
    { filename: file.name, pageCount: String(pages.length) },
    { body: file, signal },
  );
  if (sent.status === 413) return { ok: false, reason: "too-large" };
  if (sent.status === 415) return { ok: false, reason: "not-pdf" };
  if (sent.presenterToken === undefined) return { ok: false, reason: "failed" };
  return {
    ok: true,
    upload: { presenterToken: sent.presenterToken, filename: file.name, pages, nextPageIndex: 0 },
  };
}

export function preparePresentation(file: File, signal: AbortSignal): Promise<PrepareResult> {
  return prepareSlides(file, signal, async (query, init) => {
    const created = await client.api.presentations.$post({ query }, { init });
    if (created.status !== 201) return { status: created.status };
    return { status: created.status, presenterToken: (await created.json()).presenterToken };
  });
}

// 画像を送って完了するまでは、発表を引くと差し替える前のスライドが返る
export function prepareReplacement(
  presenterToken: string,
  file: File,
  signal: AbortSignal,
): Promise<PrepareResult> {
  return prepareSlides(file, signal, async (query, init) => {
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
): Promise<{ ok: true } | { ok: false; reason: ImportError }> {
  const presenter = client.api.presenter[":presenterToken"];
  const slides = presenter.slides[":slideNumber"];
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
