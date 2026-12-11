import type { SlidePage } from "./import-pdf";
import type { Slide } from "./PresentationSetupScreen";

export type RenderedSlide = { thumbnailUrl: string; imageUrl: string };

export class RenderedSlides {
  private slides: RenderedSlide[] = [];

  constructor(private onChange: (slides: RenderedSlide[]) => void) {}

  add = (page: SlidePage) => {
    const slide = {
      thumbnailUrl: URL.createObjectURL(page.thumbnail),
      imageUrl: URL.createObjectURL(page.image),
    };
    this.slides = [...this.slides, slide];
    this.onChange(this.slides);
  };

  clear = () => {
    for (const { thumbnailUrl, imageUrl } of this.slides) {
      URL.revokeObjectURL(thumbnailUrl);
      URL.revokeObjectURL(imageUrl);
    }
    this.slides = [];
    this.onChange(this.slides);
  };
}

export function slidesWhileReplacing(
  current: readonly Slide[],
  rendered: readonly RenderedSlide[],
): Slide[] {
  return [
    ...rendered.map((page, index) => ({ ...page, script: current[index]?.script ?? "" })),
    ...current.slice(rendered.length),
  ];
}
