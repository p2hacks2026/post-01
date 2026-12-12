import { beforeEach, expect, test, vi } from "vitest";
import type { ImportProgress } from "./import-progress";
import { SlideImport } from "./import-slides";
import { fakePdf, fakeServer } from "./test-helpers";

vi.mock("../../api", () => import("./test-helpers").then((helpers) => helpers.apiModule));
vi.mock("../../features/pdf/loadPdf", () =>
  import("./test-helpers").then((helpers) => helpers.loadPdfModule),
);
vi.mock("../../features/pdf/renderPageImage", () =>
  import("./test-helpers").then((helpers) => helpers.renderPageImageModule),
);

const file = new File(["%PDF-"], "a.pdf");

beforeEach(() => {
  fakeServer.reset();
  fakePdf.reset();
});

// 画面に起きた変化を、起きた順に持つ
function fakeScreen() {
  const events: string[] = [];
  const progresses: ImportProgress[] = [];
  return {
    events,
    progresses,
    pages: () => events.slice(events.lastIndexOf("discard") + 1).filter((e) => e === "add").length,
    addPage: () => void events.push("add"),
    discardPages: () => void events.push("discard"),
    showImporting: () => void events.push("importing"),
    showProgress: (progress: ImportProgress) => void progresses.push(progress),
    showError: (error: string) => void events.push(`error ${error}`),
    open: vi.fn(async (): Promise<"names-save-failed" | "open-failed" | undefined> => undefined),
  };
}

const errors = (events: string[]) => events.filter((event) => event.startsWith("error"));

test("全ページを送れたとき、描いたページを残したまま発表を開く", async () => {
  fakePdf.pageCount = 3;
  const screen = fakeScreen();

  await new SlideImport().run(file, screen);

  expect(screen.events).toEqual(["discard", "importing", "add", "add", "add"]);
  expect(screen.progresses[0]).toEqual({ total: 3, rendered: 0, uploaded: 0 });
  expect(screen.progresses.at(-1)).toEqual({ total: 3, rendered: 3, uploaded: 3 });
  expect(screen.open).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ presenterToken: "token", filename: "a.pdf" }),
    expect.any(AbortSignal),
  );
});

test.each([
  ["1ページの PDF のそのページ", 1, 1],
  ["最初のページ", 8, 1],
  ["最後のページ", 8, 8],
])(
  "%sを送れないとき、描画を止めてページを残し、再試行で残りを描いて送る",
  async (_, pageCount, failing) => {
    fakePdf.pageCount = pageCount;
    fakeServer.failingSlide = failing;
    const screen = fakeScreen();
    const slideImport = new SlideImport();

    await slideImport.run(file, screen);
    const atFailure = screen.pages();
    await fakePdf.closed();

    expect(atFailure).toBeGreaterThanOrEqual(failing);
    expect(screen.pages()).toBe(atFailure);
    expect(screen.events.at(-1)).toBe("error upload-failed");
    expect(screen.progresses.at(-1)).not.toEqual({
      total: pageCount,
      rendered: pageCount,
      uploaded: pageCount,
    });
    expect(screen.open).not.toHaveBeenCalled();
    fakeServer.failingSlide = 0;
    await slideImport.run(undefined, screen);
    await fakePdf.closed();
    expect(fakeServer.uploaded.toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: pageCount }, (_unused, index) => index + 1),
    );
    expect(screen.pages()).toBe(pageCount);
    expect(screen.progresses.at(-1)).toEqual({
      total: pageCount,
      rendered: pageCount,
      uploaded: pageCount,
    });
    expect(screen.events.filter((event) => event === "discard")).toHaveLength(1);
    expect(screen.open).toHaveBeenCalledOnce();
  },
);

test.each(["names-save-failed", "open-failed"] as const)(
  "%s の再試行は、描いたページを残し、発表を開く処理だけやり直す",
  async (reason) => {
    fakePdf.pageCount = 2;
    const screen = fakeScreen();
    screen.open.mockResolvedValueOnce(reason);
    const slideImport = new SlideImport();

    await slideImport.run(file, screen);

    expect(screen.events.at(-1)).toBe(`error ${reason}`);
    expect(screen.pages()).toBe(2);
    await slideImport.run(undefined, screen);
    expect(screen.open).toHaveBeenCalledTimes(2);
    expect(fakeServer.uploaded).toHaveLength(2);
    expect(fakeServer.completed).toBe(1);
    expect(fakePdf.opened).toBe(1);
  },
);

test.each([
  ["1ページの PDF のそのページ", 1, 1],
  ["最初のページ", 8, 1],
  ["最後のページ", 8, 8],
])("%sを描けないとき、描いたページを消して失敗を出す", async (_, pageCount, failing) => {
  fakePdf.pageCount = pageCount;
  fakePdf.failingPage = failing;
  const screen = fakeScreen();

  await new SlideImport().run(file, screen);

  expect(screen.events.slice(-2)).toEqual(["discard", "error failed"]);
  expect(screen.open).not.toHaveBeenCalled();
});

test.each([
  [413, "too-large"],
  [415, "not-pdf"],
  [500, "failed"],
])("PDF の送信に %i が返ったとき、描いたページを消して %s を出す", async (status, error) => {
  fakePdf.pageCount = 8;
  fakeServer.rejectedPdfStatus = status;
  let respond!: () => void;
  fakeServer.beforePdfResponse = new Promise((resolve) => {
    respond = resolve;
  });
  const screen = fakeScreen();

  const running = new SlideImport().run(file, screen);
  await vi.waitFor(() => expect(screen.pages()).toBeGreaterThan(0));
  respond();
  await running;
  await fakePdf.closed();

  expect(errors(screen.events)).toEqual([`error ${error}`]);
  expect(screen.pages()).toBe(0);
  expect(fakeServer.uploaded).toEqual([]);
});

test("完了を断られたとき、描いたページを消し、再試行しても送らない", async () => {
  fakeServer.completeStatus = 409;
  const screen = fakeScreen();
  const slideImport = new SlideImport();

  await slideImport.run(file, screen);

  expect(errors(screen.events)).toEqual(["error failed"]);
  expect(screen.pages()).toBe(0);
  await slideImport.run(undefined, screen);
  expect(fakeServer.completed).toBe(1);
});

test("ファイルを選び直すと、前の描画と送信を止め、新しい PDF だけを開く", async () => {
  fakePdf.pageCount = 8;
  const first = fakeScreen();
  const second = fakeScreen();
  const slideImport = new SlideImport();
  let replacement!: Promise<void>;
  first.addPage = () => {
    first.events.push("add");
    fakePdf.pageCount = 1;
    replacement = slideImport.run(new File(["%PDF-"], "b.pdf"), second);
  };

  await slideImport.run(file, first);
  await replacement;
  await fakePdf.closed();

  expect(first.events).toEqual(["discard", "importing", "add"]);
  expect(first.open).not.toHaveBeenCalled();
  expect(second.events).toEqual(["discard", "importing", "add"]);
  expect(second.open).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ filename: "b.pdf" }),
    expect.any(AbortSignal),
  );
  expect(fakeServer.uploaded).toEqual([1]);
});

test.each([
  ["最初のページを描いた", 1],
  ["最後のページを描いた", 8],
])("%sところで画面を離れると、描画と送信を止め、画面を変えない", async (_, leaveAt) => {
  fakePdf.pageCount = 8;
  let respond!: () => void;
  const waiting = new Promise<void>((resolve) => {
    respond = resolve;
  });
  fakeServer.beforeImageResponse = () => waiting;
  const screen = fakeScreen();
  const slideImport = new SlideImport();
  const addPage = screen.addPage;
  let added = 0;
  screen.addPage = () => {
    addPage();
    if (++added === leaveAt) slideImport.stop();
  };

  const running = slideImport.run(file, screen);
  await fakePdf.closed();
  respond();
  await running;

  expect(screen.events).toEqual(["discard", "importing", ...Array(leaveAt).fill("add")]);
  expect(fakeServer.uploaded).toEqual([]);
  expect(fakeServer.completed).toBe(0);
  expect(screen.open).not.toHaveBeenCalled();
});
