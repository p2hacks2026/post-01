import type { Slide } from "@shared/presentation";

// 参加リンクの文字列は D1 に保存している形で渡す
export function slideImageUrls(joinCode: string, pageCount: number): Slide[] {
  return Array.from({ length: pageCount }, (_, index) => {
    const base = `/api/slide-images/${joinCode}/${index + 1}`;
    return { thumbnailUrl: `${base}/thumbnail.webp`, imageUrl: `${base}/image.webp` };
  });
}
