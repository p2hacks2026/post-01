import { beforeEach, expect, test, vi } from "vitest";
import { replaceSlides } from "./replace-slides";
import { fakePdf, fakeServer } from "./test-helpers";

vi.mock("../../api", () => import("./test-helpers").then((helpers) => helpers.apiModule));
vi.mock("../../features/pdf/loadPdf", () =>
  import("./test-helpers").then((helpers) => helpers.loadPdfModule),
);
vi.mock("../../features/pdf/renderPageImage", () =>
  import("./test-helpers").then((helpers) => helpers.renderPageImageModule),
);

const FAILED = "PDFを差し替えられませんでした。もう一度お試しください";

beforeEach(() => {
  fakeServer.reset();
  fakePdf.reset();
});

async function replace() {
  const events: string[] = [];
  let pages = 0;
  await replaceSlides("token", new File(["%PDF-"], "new.pdf"), new AbortController().signal, {
    addPage: () => events.push(`add ${++pages}`),
    discardPages: () => events.push("discard"),
    notify: (message) => events.push(`notify ${message}`),
    reload: async () => {
      events.push("reload");
    },
  });
  return events;
}

test("全ページを送れたとき、描いたページから順に出し、引き直してから描いたページを捨てる", async () => {
  fakePdf.pageCount = 3;

  expect(await replace()).toEqual(["add 1", "add 2", "add 3", "reload", "discard"]);
  expect(fakeServer.uploaded.toSorted((a, b) => a - b)).toEqual([1, 2, 3]);
  expect(fakeServer.completed).toBe(1);
});

test("1ページの PDF のとき、そのページを送って引き直す", async () => {
  fakePdf.pageCount = 1;

  expect(await replace()).toEqual(["add 1", "reload", "discard"]);
  expect(fakeServer.uploaded).toEqual([1]);
});

test.each([
  ["1ページの PDF のそのページ", 1, 1],
  ["最初のページ", 8, 1],
  ["最後のページ", 8, 8],
])(
  "%sを送れないとき、描いたページを捨てて古い一覧に戻し、失敗を知らせる",
  async (_, pageCount, failing) => {
    fakePdf.pageCount = pageCount;
    fakeServer.failingSlide = failing;

    const events = await replace();

    expect(events.slice(-2)).toEqual([`notify ${FAILED}`, "discard"]);
    expect(events).not.toContain("reload");
    expect(fakeServer.completed).toBe(0);
  },
);

test.each([
  ["1ページの PDF のそのページ", 1, 1],
  ["最初のページ", 8, 1],
  ["最後のページ", 8, 8],
])(
  "%sを描けないとき、描いたページを捨てて古い一覧に戻し、失敗を知らせる",
  async (_, pageCount, failing) => {
    fakePdf.pageCount = pageCount;
    fakePdf.failingPage = failing;

    const events = await replace();

    expect(events.slice(-2)).toEqual([`notify ${FAILED}`, "discard"]);
    expect(events.filter((event) => event.startsWith("add"))).toHaveLength(failing - 1);
    expect(fakeServer.completed).toBe(0);
  },
);

test("PDF の送信を断られたとき、理由を知らせ、そのあとはページを出さない", async () => {
  fakePdf.pageCount = 8;
  fakeServer.pdfStatus = 415;

  const events = await replace();
  await fakePdf.closed();

  expect(events.slice(-2)).toEqual(["notify PDF ファイルを選んでください", "discard"]);
  expect(events.length).toBeLessThan(8);
  expect(fakeServer.uploaded).toEqual([]);
});
