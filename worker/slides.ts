import type { Slide } from "@shared/presentation";

// 参加リンクの文字列は D1 に保存している形で渡す
export function slideImageUrls(
  joinCode: string,
  slidesVersion: string,
  pageCount: number,
): Slide[] {
  return Array.from({ length: pageCount }, (_, index) => {
    const base = `/api/slide-images/${joinCode}/${slidesVersion}/${index + 1}`;
    return { thumbnailUrl: `${base}/thumbnail.webp`, imageUrl: `${base}/image.webp` };
  });
}

export type SlideImageFile = "thumbnail.webp" | "image.webp";

const SLIDE_IMAGE_FILES: readonly SlideImageFile[] = ["thumbnail.webp", "image.webp"];

export function pdfKey(presentationId: string, slidesVersion: string) {
  return `pdfs/${presentationId}/${slidesVersion}.pdf`;
}

export function slideImageKey(
  joinCode: string,
  slidesVersion: string,
  slideNumber: number,
  file: SlideImageFile,
) {
  return `slides/${joinCode}/${slidesVersion}/${slideNumber}/${file}`;
}

// list は1回で最大1000件なので、cursor で続きを読む
export async function hasAllSlideImages(
  bucket: R2Bucket,
  joinCode: string,
  slidesVersion: string,
  pageCount: number,
) {
  const stored = new Set<string>();
  let cursor: string | undefined;
  do {
    const listed = await bucket.list({ prefix: `slides/${joinCode}/${slidesVersion}/`, cursor });
    for (const object of listed.objects) stored.add(object.key);
    cursor = listed.truncated ? listed.cursor : undefined;
  } while (cursor !== undefined);
  for (let slideNumber = 1; slideNumber <= pageCount; slideNumber++) {
    for (const file of SLIDE_IMAGE_FILES) {
      if (!stored.has(slideImageKey(joinCode, slidesVersion, slideNumber, file))) return false;
    }
  }
  return true;
}
