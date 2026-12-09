import type { PresentationProgress, PresentationState, Slide } from "@shared/presentation";
import { stubImagesBase64 } from "./stub-images";

// 仮の応答に使う値で、各ルートを実装するときに D1 と R2 の読み書きに置き換える

const SLIDE_COUNT = 5;

export const STUB_IMAGE_KEY_PREFIX = "stub/";

export type StubPresentation = PresentationProgress & {
  slides: Slide[];
  scripts: string[];
  shownSlides: number[];
};

const slides: Slide[] = Array.from({ length: SLIDE_COUNT }, (_, index) => ({
  thumbnailUrl: `/api/slide-images/${STUB_IMAGE_KEY_PREFIX}${index + 1}/thumbnail.webp`,
  imageUrl: `/api/slide-images/${STUB_IMAGE_KEY_PREFIX}${index + 1}/image.webp`,
}));
const scripts = slides.map(() => "");

// 状態は保存していないので、どの発表もルートが渡した状態で返す
export function stubPresentation(state: PresentationState = "preparing"): StubPresentation {
  if (state === "preparing") return { slides, scripts, state, currentSlide: null, shownSlides: [] };
  return { slides, scripts, state, currentSlide: 1, shownSlides: [1] };
}

export function stubImage(key: string) {
  const base64 = stubImagesBase64.get(key.slice(STUB_IMAGE_KEY_PREFIX.length));
  if (base64 === undefined) return undefined;
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}
