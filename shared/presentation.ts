export type PresentationState = "preparing" | "presenting" | "ended";

export type PresentationProgress = {
  state: PresentationState;
  // 一度も開始していない発表では null で、準備に戻したあとと終了のあとは最後に出していたスライドの番号
  currentSlide: number | null;
};

export type Slide = { thumbnailUrl: string; imageUrl: string };
export type PresenterSlide = Slide & { script: string };

export type PresenterPresentation = PresentationProgress & {
  // 最後に発表中になった時刻と、終了している間だけ入る終了の時刻。Unix 時刻のミリ秒で、一度も開始していない発表では両方が null
  startedAt: number | null;
  endedAt: number | null;
  // 「！」が1件でも届いていれば true で、PDF を入れ直せない
  hasExclamations: boolean;
  joinCode: string;
  presentationName: string;
  // 入力していないときは空の文字列
  presenterName: string;
  slides: PresenterSlide[];
};

export type ScreenPresentation = PresentationProgress & { slides: Slide[] };

export type AudiencePresentation = PresentationProgress & {
  // 最後に発表中になった時刻と、終了している間だけ入る終了の時刻。Unix 時刻のミリ秒で、一度も開始していない発表では両方が null
  startedAt: number | null;
  endedAt: number | null;
  presentationName: string;
  // 入力していないときは空の文字列
  presenterName: string;
  slides: Slide[];
  // 発表者が出した中で最大のスライド番号で、一度も開始していない発表では0
  maxShownSlide: number;
};

export type CreatedPresentation = { presenterToken: string; joinCode: string };
