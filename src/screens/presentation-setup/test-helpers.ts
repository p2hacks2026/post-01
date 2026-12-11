import { hc } from "hono/client";
import { expect, vi } from "vitest";
import type { AppType } from "../../../worker/index";

export const fakeServer = {
  rejectedPdfStatus: 0,
  completeStatus: 204,
  failingSlide: 0,
  uploaded: [] as number[],
  completed: 0,
  imageRequests: [] as { slideNumber: number; signal: AbortSignal | null | undefined }[],
  beforePdfResponse: Promise.resolve(),
  beforeImageResponse: (_slideNumber: number) => Promise.resolve(),
  reset() {
    this.rejectedPdfStatus = 0;
    this.completeStatus = 204;
    this.failingSlide = 0;
    this.uploaded = [];
    this.completed = 0;
    this.imageRequests = [];
    this.beforePdfResponse = Promise.resolve();
    this.beforeImageResponse = () => Promise.resolve();
  },
};

async function fetch(input: RequestInfo | URL, init?: RequestInit) {
  init?.signal?.throwIfAborted();
  const { pathname } = new URL(input instanceof Request ? input.url : input);
  const creating = pathname === "/api/presentations";
  if (creating || pathname.endsWith("/pdf")) {
    await fakeServer.beforePdfResponse;
    if (fakeServer.rejectedPdfStatus) {
      return new Response(null, { status: fakeServer.rejectedPdfStatus });
    }
    return creating
      ? Response.json({ presenterToken: "token" }, { status: 201 })
      : new Response(null, { status: 204 });
  }
  if (pathname.endsWith("/complete")) {
    fakeServer.completed++;
    return new Response(null, { status: fakeServer.completeStatus });
  }
  const slideNumber = Number(pathname.split("/").at(-2));
  fakeServer.imageRequests.push({ slideNumber, signal: init?.signal });
  await fakeServer.beforeImageResponse(slideNumber);
  init?.signal?.throwIfAborted();
  if (slideNumber === fakeServer.failingSlide) return new Response(null, { status: 500 });
  fakeServer.uploaded.push(slideNumber);
  return new Response(null, { status: 204 });
}

export const apiModule = { client: hc<AppType>("http://example.com", { fetch }) };

export const fakePdf = {
  pageCount: 1,
  failingPage: 0,
  opened: 0,
  destroyed: 0,
  // 開いた PDF がすべて閉じると、描画は終わるか止まっている
  closed: () =>
    vi.waitFor(() => {
      expect(fakePdf.opened).toBeGreaterThan(0);
      expect(fakePdf.destroyed).toBe(fakePdf.opened);
    }),
  reset() {
    this.pageCount = 1;
    this.failingPage = 0;
    this.opened = 0;
    this.destroyed = 0;
  },
};

export const loadPdfModule = {
  loadPdf: async () => {
    fakePdf.opened++;
    const destroy = async () => {
      fakePdf.destroyed++;
    };
    return { ok: true, pdf: { numPages: fakePdf.pageCount, loadingTask: { destroy } } };
  },
};

export const renderPageImageModule = {
  THUMBNAIL_LONG_SIDE: 320,
  DISPLAY_LONG_SIDE: 1920,
  renderPageImage: async (_: unknown, pageNumber: number) => {
    await new Promise((resolve) => setTimeout(resolve));
    if (pageNumber === fakePdf.failingPage) throw new Error("render failed");
    return new Blob(["webp"], { type: "image/webp" });
  },
};
