export type PresentationState = "preparing" | "presenting" | "ended";

export type PresentationProgress = {
  state: PresentationState;
  // 準備中は null で、終了のあとは最後に出していたスライドの番号
  currentSlide: number | null;
};

export type Slide = { thumbnailUrl: string; imageUrl: string };
export type PresenterSlide = Slide & { script: string };

export type PresenterPresentation = PresentationProgress & {
  joinCode: string;
  slides: PresenterSlide[];
};

export type ScreenPresentation = PresentationProgress & { slides: Slide[] };

export type AudiencePresentation = PresentationProgress & {
  slides: Slide[];
  shownSlides: number[];
};

export type CreatedPresentation = { presenterToken: string; joinCode: string };
