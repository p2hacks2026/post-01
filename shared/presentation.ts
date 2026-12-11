export type PresentationState = "preparing" | "presenting" | "ended";

export type PresentationProgress = {
  state: PresentationState;
  // 準備中は null で、終了のあとは最後に出していたスライドの番号
  currentSlide: number | null;
};

export type Slide = { thumbnailUrl: string; imageUrl: string };
export type PresenterSlide = Slide & { script: string };

export type PresenterPresentation = PresentationProgress & {
  // 発表中になった時刻と終了した時刻。Unix 時刻のミリ秒で、その時点になるまでは null
  startedAt: number | null;
  endedAt: number | null;
  joinCode: string;
  presentationName: string;
  // 入力していないときは空の文字列
  presenterName: string;
  slides: PresenterSlide[];
};

export type ScreenPresentation = PresentationProgress & { slides: Slide[] };

export type AudiencePresentation = PresentationProgress & {
  // 発表中になった時刻と終了した時刻。Unix 時刻のミリ秒で、その時点になるまでは null
  startedAt: number | null;
  endedAt: number | null;
  presentationName: string;
  // 入力していないときは空の文字列
  presenterName: string;
  slides: Slide[];
  // 発表者が出した中で最大のスライド番号で、準備中は0
  maxShownSlide: number;
};

export type CreatedPresentation = { presenterToken: string; joinCode: string };
