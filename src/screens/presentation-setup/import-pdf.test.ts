import { beforeEach, expect, test, vi } from "vitest";
import { preparePresentation, uploadSlides } from "./import-pdf";
import { fakePdf, fakeServer } from "./test-helpers";

vi.mock("../../api", () => import("./test-helpers").then((helpers) => helpers.apiModule));
vi.mock("../../features/pdf/loadPdf", () =>
  import("./test-helpers").then((helpers) => helpers.loadPdfModule),
);
vi.mock("../../features/pdf/renderPageImage", () =>
  import("./test-helpers").then((helpers) => helpers.renderPageImageModule),
);

const { signal } = new AbortController();

beforeEach(() => {
  fakeServer.reset();
  fakePdf.reset();
});

async function prepare(pageCount: number, onPage: () => void = () => {}) {
  fakePdf.pageCount = pageCount;
  const prepared = await preparePresentation(new File(["%PDF-"], "a.pdf"), signal, onPage);
  if (!prepared.ok) throw new Error(prepared.reason);
  return prepared.upload;
}

const slideNumbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

test("画像の送信が終わらなくても全ページを描いて出し、同時に送るのは6枚までにする", async () => {
  let respond!: () => void;
  const waiting = new Promise<void>((resolve) => {
    respond = resolve;
  });
  fakeServer.beforeImageResponse = () => waiting;
  const onPage = vi.fn();

  const upload = await prepare(7, onPage);
  const uploading = uploadSlides(upload, signal);
  await fakePdf.closed();

  expect(onPage).toHaveBeenCalledTimes(7);
  expect(fakeServer.imageRequests).toHaveLength(6);
  respond();
  expect(await uploading).toEqual({ ok: true });
  expect(fakeServer.uploaded.toSorted((a, b) => a - b)).toEqual(slideNumbers(7));
});

test.each([1, 8])(
  "%iページ目を送れなかったあとに送り直すと、送れていないページだけを送って完了する",
  async (failing) => {
    const upload = await prepare(8);
    fakeServer.failingSlide = failing;
    await expect(uploadSlides(upload, signal)).rejects.toThrow("Slide upload failed");
    fakeServer.failingSlide = 0;

    expect(await uploadSlides(upload, signal)).toEqual({ ok: true });
    expect(fakeServer.uploaded.toSorted((a, b) => a - b)).toEqual(slideNumbers(8));
    expect(fakeServer.completed).toBe(1);
  },
);

test("1枚を送れないと、送信中のほかの5本も中止し、7枚目を送らない", async () => {
  let respondFirst!: () => void;
  let respondOthers!: () => void;
  const first = new Promise<void>((resolve) => {
    respondFirst = resolve;
  });
  const others = new Promise<void>((resolve) => {
    respondOthers = resolve;
  });
  fakeServer.failingSlide = 1;
  fakeServer.beforeImageResponse = (number) => (number === 1 ? first : others);
  const upload = await prepare(8);
  const uploading = uploadSlides(upload, signal);
  await vi.waitFor(() => expect(fakeServer.imageRequests).toHaveLength(6));
  respondFirst();
  await expect(uploading).rejects.toThrow("Slide upload failed");
  respondOthers();
  expect(fakeServer.imageRequests.map(({ slideNumber }) => slideNumber)).toEqual(slideNumbers(6));
  expect(fakeServer.imageRequests.slice(1).map(({ signal }) => signal?.aborted)).toEqual(
    Array(5).fill(true),
  );
  expect(fakeServer.uploaded).toEqual([]);
  expect(fakeServer.completed).toBe(0);
});
