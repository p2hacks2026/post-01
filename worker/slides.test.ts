import { expect, test } from "vitest";
import { hasAllSlideImages } from "./slides";

// list が2回に分けて返す R2
function pagedBucket(pages: string[][]) {
  const prefixes: (string | undefined)[] = [];
  const bucket = {
    async list({ prefix, cursor }: R2ListOptions) {
      prefixes.push(prefix);
      const index = cursor === undefined ? 0 : Number(cursor);
      const truncated = index < pages.length - 1;
      return {
        objects: (pages[index] ?? []).map((key) => ({ key })),
        truncated,
        cursor: truncated ? String(index + 1) : undefined,
      };
    },
  } as unknown as R2Bucket;
  return { bucket, prefixes };
}

const keys = (slideNumber: number) => [
  `slides/ABCDEF/v1/${slideNumber}/thumbnail.webp`,
  `slides/ABCDEF/v1/${slideNumber}/image.webp`,
];

test("2回目の list で返った画像も数えて、全ページの2枚がそろっていれば true を返す", async () => {
  const { bucket, prefixes } = pagedBucket([keys(1), keys(2)]);

  expect(await hasAllSlideImages(bucket, "ABCDEF", "v1", 2)).toBe(true);
  expect(prefixes).toEqual(["slides/ABCDEF/v1/", "slides/ABCDEF/v1/"]);
});

test("1ページでも表示用の画像がなければ false を返す", async () => {
  const { bucket } = pagedBucket([keys(1), [`slides/ABCDEF/v1/2/thumbnail.webp`]]);

  expect(await hasAllSlideImages(bucket, "ABCDEF", "v1", 2)).toBe(false);
});

test("別のバージョンの画像はそろっていても数えず false を返す", async () => {
  const { bucket } = pagedBucket([
    ["slides/ABCDEF/v0/1/thumbnail.webp", "slides/ABCDEF/v0/1/image.webp"],
  ]);

  expect(await hasAllSlideImages(bucket, "ABCDEF", "v1", 1)).toBe(false);
});
