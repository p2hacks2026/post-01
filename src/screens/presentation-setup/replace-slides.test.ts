import { beforeEach, expect, test, vi } from "vitest";
import type { ImportProgress } from "./import-progress";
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
  const progresses: ImportProgress[] = [];
  let pages = 0;
  await replaceSlides("token", new File(["%PDF-"], "new.pdf"), new AbortController().signal, {
    addPage: () => events.push(`add ${++pages}`),
    showProgress: (progress) => progresses.push(progress),
    restore: async () => {
      events.push("restore");
    },
    notify: (message) => events.push(`notify ${message}`),
    reload: async () => {
      events.push("reload");
    },
  });
  return { events, progresses };
}

test("全ページを送れたとき、描いたページから順に出して引き直す", async () => {
  fakePdf.pageCount = 3;

  const { events, progresses } = await replace();

  expect(events).toEqual(["add 1", "add 2", "add 3", "reload"]);
  expect(progresses[0]).toEqual({ total: 3, rendered: 0, uploaded: 0 });
  expect(progresses.at(-1)).toEqual({ total: 3, rendered: 3, uploaded: 3 });
  expect(fakeServer.uploaded.toSorted((a, b) => a - b)).toEqual([1, 2, 3]);
  expect(fakeServer.completed).toBe(1);
});

test("1ページの PDF のとき、そのページを送って引き直す", async () => {
  fakePdf.pageCount = 1;

  const { events, progresses } = await replace();

  expect(events).toEqual(["add 1", "reload"]);
  expect(progresses[0]).toEqual({ total: 1, rendered: 0, uploaded: 0 });
  expect(progresses.at(-1)).toEqual({ total: 1, rendered: 1, uploaded: 1 });
  expect(fakeServer.uploaded).toEqual([1]);
});

test.each([
  ["1ページの PDF のそのページ", 1, 1],
  ["最初のページ", 8, 1],
  ["最後のページ", 8, 8],
])("%sを送れないとき、古い一覧に戻してから、失敗を知らせる", async (_, pageCount, failing) => {
  fakePdf.pageCount = pageCount;
  fakeServer.failingSlide = failing;

  const { events, progresses } = await replace();

  expect(events.slice(-2)).toEqual(["restore", `notify ${FAILED}`]);
  expect(events).not.toContain("reload");
  expect(progresses.at(-1)).not.toEqual({
    total: pageCount,
    rendered: pageCount,
    uploaded: pageCount,
  });
  expect(fakeServer.completed).toBe(0);
});

test.each([
  ["1ページの PDF のそのページ", 1, 1],
  ["最初のページ", 8, 1],
  ["最後のページ", 8, 8],
])("%sを描けないとき、古い一覧に戻してから、失敗を知らせる", async (_, pageCount, failing) => {
  fakePdf.pageCount = pageCount;
  fakePdf.failingPage = failing;

  const { events, progresses } = await replace();

  expect(events.slice(-2)).toEqual(["restore", `notify ${FAILED}`]);
  expect(events.filter((event) => event.startsWith("add"))).toHaveLength(failing - 1);
  expect(progresses.at(-1)).not.toEqual({
    total: pageCount,
    rendered: pageCount,
    uploaded: pageCount,
  });
  expect(fakeServer.completed).toBe(0);
});

test("PDF の送信を断られたとき、理由を知らせ、そのあとはページを出さない", async () => {
  fakePdf.pageCount = 8;
  fakeServer.rejectedPdfStatus = 415;

  const { events } = await replace();
  await fakePdf.closed();

  expect(events.slice(-2)).toEqual(["restore", "notify PDF ファイルを選んでください"]);
  expect(events.length).toBeLessThan(8);
  expect(fakeServer.uploaded).toEqual([]);
});

test("画面を離れたときは画面を変えず、残りのページを描かず、画像を送らない", async () => {
  fakePdf.pageCount = 8;
  const left = new AbortController();
  const events: string[] = [];
  const progresses: ImportProgress[] = [];

  await replaceSlides("token", new File(["%PDF-"], "new.pdf"), left.signal, {
    addPage: () => {
      events.push("add");
      left.abort();
    },
    showProgress: (progress) => progresses.push(progress),
    restore: async () => {
      events.push("restore");
    },
    notify: () => events.push("notify"),
    reload: async () => {
      events.push("reload");
    },
  });
  await fakePdf.closed();

  expect(events).toEqual(["add"]);
  expect(progresses).toEqual([{ total: 8, rendered: 0, uploaded: 0 }]);
  expect(fakeServer.uploaded).toEqual([]);
  expect(fakeServer.completed).toBe(0);
});
