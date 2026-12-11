import type { RenderedSlide } from "./PresentationSetupScreen";

export function shownSlideIndex(selectedIndex: number, count: number) {
  return Math.min(selectedIndex, count - 1);
}

function preload(url: string) {
  const image = new Image();
  image.src = url;
  return image.decode();
}

export async function preloadSlides(
  slides: readonly RenderedSlide[],
  selectedIndex: () => number,
  signal: AbortSignal,
) {
  const selected = () => slides[shownSlideIndex(selectedIndex(), slides.length)];
  let slide = selected();
  const loading = slides.map(({ thumbnailUrl }) => preload(thumbnailUrl));
  if (slide) loading.push(preload(slide.imageUrl));
  await Promise.all(loading);
  signal.throwIfAborted();
  while (slide !== selected()) {
    slide = selected();
    if (slide) await preload(slide.imageUrl);
    signal.throwIfAborted();
  }
}
