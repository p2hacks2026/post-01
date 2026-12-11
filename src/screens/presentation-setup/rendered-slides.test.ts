import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { RenderedSlides, slidesWhileReplacing } from "./rendered-slides";

const page = () => ({
  thumbnail: new File([], "thumbnail.webp"),
  image: new File([], "image.webp"),
});

const revoke = vi.fn();

beforeEach(() => {
  let created = 0;
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:${++created}`);
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(revoke);
  revoke.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
});

test("足したページを順に URL にして知らせる", () => {
  const onChange = vi.fn();
  const rendered = new RenderedSlides(onChange);

  rendered.add(page());
  rendered.add(page());

  expect(onChange).toHaveBeenLastCalledWith([
    { thumbnailUrl: "blob:1", imageUrl: "blob:2" },
    { thumbnailUrl: "blob:3", imageUrl: "blob:4" },
  ]);
});

test("消すと、作った URL を1回ずつ破棄して空を知らせる", () => {
  const onChange = vi.fn();
  const rendered = new RenderedSlides(onChange);
  rendered.add(page());
  rendered.add(page());

  rendered.clear();
  rendered.clear();

  expect(revoke.mock.calls).toEqual([["blob:1"], ["blob:2"], ["blob:3"], ["blob:4"]]);
  expect(onChange).toHaveBeenLastCalledWith([]);
});

test("ページを足していないとき、消しても URL を破棄しない", () => {
  new RenderedSlides(vi.fn()).clear();

  expect(revoke).not.toHaveBeenCalled();
});

const old = [1, 2, 3].map((n) => ({
  thumbnailUrl: `old-t${n}`,
  imageUrl: `old-i${n}`,
  script: `台本${n}`,
}));
const drawn = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    thumbnailUrl: `new-t${index + 1}`,
    imageUrl: `new-i${index + 1}`,
  }));

test.each([
  [0, ["old-i1", "old-i2", "old-i3"]],
  [1, ["new-i1", "old-i2", "old-i3"]],
  [3, ["new-i1", "new-i2", "new-i3"]],
  [4, ["new-i1", "new-i2", "new-i3", "new-i4"]],
])(
  "差し替えで %i ページ描いたとき、同じ番号から置き換え、件数を前より減らさない",
  (count, images) => {
    expect(slidesWhileReplacing(old, drawn(count)).map((slide) => slide.imageUrl)).toEqual(images);
  },
);

test("差し替え中の台本は同じ番号のものを出し、増えたページは空にする", () => {
  expect(slidesWhileReplacing(old, drawn(4)).map((slide) => slide.script)).toEqual([
    "台本1",
    "台本2",
    "台本3",
    "",
  ]);
});
