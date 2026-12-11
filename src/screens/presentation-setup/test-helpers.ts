import { hc } from "hono/client";
import type { AppType } from "../../../worker/index";

export const fakeServer = {
  pdfStatus: 204,
  failingSlide: 0,
  uploaded: [] as number[],
  completed: 0,
  sending: 0,
  beforeImageResponse: Promise.resolve(),
  reset() {
    this.pdfStatus = 204;
    this.failingSlide = 0;
    this.uploaded = [];
    this.completed = 0;
    this.sending = 0;
    this.beforeImageResponse = Promise.resolve();
  },
};

async function fetch(input: RequestInfo | URL, init?: RequestInit) {
  const { pathname } = new URL(input instanceof Request ? input.url : input);
  if (pathname === "/api/presentations") {
    return Response.json({ presenterToken: "token" }, { status: 201 });
  }
  if (pathname.endsWith("/pdf")) return new Response(null, { status: fakeServer.pdfStatus });
  if (pathname.endsWith("/complete")) {
    fakeServer.completed++;
    return new Response(null, { status: 204 });
  }
  const slideNumber = Number(pathname.split("/").at(-2));
  fakeServer.sending++;
  await fakeServer.beforeImageResponse;
  init?.signal?.throwIfAborted();
  if (slideNumber === fakeServer.failingSlide) return new Response(null, { status: 500 });
  fakeServer.uploaded.push(slideNumber);
  return new Response(null, { status: 204 });
}

export const apiModule = { client: hc<AppType>("http://example.com", { fetch }) };

let close: () => void;
let closed: Promise<void>;

export const fakePdf = {
  pageCount: 1,
  failingPage: 0,
  closed: () => closed,
  reset() {
    this.pageCount = 1;
    this.failingPage = 0;
    closed = new Promise((resolve) => {
      close = resolve;
    });
  },
};

export const loadPdfModule = {
  loadPdf: async () => ({
    ok: true,
    pdf: { numPages: fakePdf.pageCount, loadingTask: { destroy: async () => close() } },
  }),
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
