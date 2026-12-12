import { beforeEach, expect, test, vi } from "vitest";
import { preparePresentation, prepareRetry, uploadSlides } from "./import-pdf";
import type { ImportProgress } from "./import-progress";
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

async function prepare(
  pageCount: number,
  onPage: () => void = () => {},
  onProgress: (progress: ImportProgress) => void = () => {},
) {
  fakePdf.pageCount = pageCount;
  const prepared = await preparePresentation(
    new File(["%PDF-"], "a.pdf"),
    signal,
    onPage,
    onProgress,
  );
  if (!prepared.ok) throw new Error(prepared.reason);
  return prepared.upload;
}

const noop = () => {};

const slideNumbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

test("画像の送信が終わらなくても全ページを描いて出し、同時に送るのは6枚までにする", async () => {
  let respond!: () => void;
  const waiting = new Promise<void>((resolve) => {
    respond = resolve;
  });
  fakeServer.beforeImageResponse = () => waiting;
  const onPage = vi.fn();

  const upload = await prepare(7, onPage);
  const uploading = uploadSlides(upload, signal, noop);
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
    await expect(uploadSlides(upload, signal, noop)).rejects.toThrow("Slide upload failed");
    fakeServer.failingSlide = 0;

    expect(await uploadSlides(upload, signal, noop)).toEqual({ ok: true });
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
  const uploading = uploadSlides(upload, signal, noop);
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

test("描画と送信の進み具合を 0% から 100% まで通知する", async () => {
  let respondUpload!: () => void;
  const uploadWaiting = new Promise<void>((resolve) => {
    respondUpload = resolve;
  });
  fakeServer.beforeImageResponse = () => uploadWaiting;
  const progresses: ImportProgress[] = [];

  const upload = await prepare(3, noop, (progress) => progresses.push(progress));
  const uploading = uploadSlides(upload, signal, (progress) => progresses.push(progress));
  await fakePdf.closed();

  expect(progresses).toEqual([
    { total: 3, rendered: 0, uploaded: 0 },
    { total: 3, rendered: 1, uploaded: 0 },
    { total: 3, rendered: 2, uploaded: 0 },
    { total: 3, rendered: 3, uploaded: 0 },
  ]);

  respondUpload();
  expect(await uploading).toEqual({ ok: true });
  expect(progresses.slice(4)).toEqual([
    { total: 3, rendered: 3, uploaded: 1 },
    { total: 3, rendered: 3, uploaded: 2 },
    { total: 3, rendered: 3, uploaded: 3 },
  ]);
});

test("再試行では、前の進み具合を引き継いで 100% まで通知する", async () => {
  const file = new File(["%PDF-"], "a.pdf");
  const upload = await prepare(3);
  await fakePdf.closed();
  fakeServer.failingSlide = 3;
  await expect(uploadSlides(upload, signal, noop)).rejects.toThrow("Slide upload failed");
  const uploadedBeforeRetry = fakeServer.uploaded.length;

  fakeServer.failingSlide = 0;
  const progresses: ImportProgress[] = [];
  const retried = await prepareRetry(upload, file, signal, noop, (progress) =>
    progresses.push(progress),
  );
  if (!retried.ok) throw new Error(retried.reason);
  expect(
    await uploadSlides(retried.upload, signal, (progress) => progresses.push(progress)),
  ).toEqual({ ok: true });

  expect(progresses[0]).toEqual({ total: 3, rendered: 3, uploaded: uploadedBeforeRetry });
  expect(progresses.at(-1)).toEqual({ total: 3, rendered: 3, uploaded: 3 });
});
