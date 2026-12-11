import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { preloadSlides, shownSlideIndex } from "./preload-slides";

const loading = new Map<string, { resolve: () => void; reject: () => void }>();

beforeEach(() => {
  loading.clear();
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      decode() {
        return new Promise<void>((resolve, reject) => {
          loading.set(this.src, { resolve, reject: () => reject(new Error("decode failed")) });
        });
      }
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const slides = [1, 2, 3].map((n) => ({ thumbnailUrl: `t${n}`, imageUrl: `i${n}` }));

test.each([
  [0, "i1"],
  [2, "i3"],
  [3, "i3"],
])("%i 番目を選んでいるとき、全部の一覧の画像と %s を読み込む", (selected, image) => {
  void preloadSlides(slides, () => selected, new AbortController().signal);

  expect([...loading.keys()]).toEqual(["t1", "t2", "t3", image]);
});

test("一覧と選んだページを読み終えるまで待つ", async () => {
  const done = vi.fn();
  const preloading = preloadSlides(slides, () => 0, new AbortController().signal).then(done);

  loading.get("t1")?.resolve();
  loading.get("t2")?.resolve();
  loading.get("t3")?.resolve();
  await new Promise((resolve) => setTimeout(resolve));
  expect(done).not.toHaveBeenCalled();
  loading.get("i1")?.resolve();
  await preloading;

  expect(done).toHaveBeenCalledOnce();
});

test.each([
  [0, 3, 0],
  [2, 3, 2],
  [3, 3, 2],
])("選んだ番号が %i でスライドが %i 枚のとき、%i 番目を出す", (selected, count, shown) => {
  expect(shownSlideIndex(selected, count)).toBe(shown);
});

test("待っている間に選び直すと、新しく選んだ画像も読んでから切り替える", async () => {
  let selected = 0;
  const done = vi.fn();
  const ready = preloadSlides(slides, () => selected, new AbortController().signal).then(done);
  selected = 2;
  for (const image of loading.values()) image.resolve();
  await vi.waitFor(() => expect(loading.has("i3")).toBe(true));
  expect(done).not.toHaveBeenCalled();
  loading.get("i3")?.resolve();
  await ready;
  expect(done).toHaveBeenCalledOnce();
});

test("選んだ画像を読めないときは画面を切り替えない", async () => {
  const ready = preloadSlides(slides, () => 0, new AbortController().signal);
  loading.get("i1")?.reject();
  await expect(ready).rejects.toThrow("decode failed");
});
