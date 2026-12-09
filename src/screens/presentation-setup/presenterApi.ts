import { generateJoinCode } from "@shared/join-code";
import type { SlideImages } from "../../features/pdf/renderSlideImages";

// 発表準備画面が呼ぶ API のモック。手元のメモリーに読み書きする。関数の引数と戻り値は、API の形にそろえている
// 失敗は例外で表す

export type PresentationState = "preparing" | "presenting" | "ended";

export type PresentationProgress = { state: PresentationState; currentSlide: number | null };

export type PresenterSlide = { thumbnailUrl: string; imageUrl: string; script: string };

export type PresenterPresentation = PresentationProgress & {
  joinCode: string;
  slides: PresenterSlide[];
};

export type CreatedPresentation = { presenterToken: string; joinCode: string };

const MOCK_DELAY_MS = 300;

// 再読み込みすると消える
const presentations = new Map<string, PresenterPresentation>();

function wait() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
}

function findPreparingOrThrow(presenterToken: string) {
  const presentation = presentations.get(presenterToken);
  if (!presentation) throw new Error("presentation_not_found");
  if (presentation.state !== "preparing") throw new Error("invalid_state");
  return presentation;
}

// POST /api/presentations（#48）
export async function createPresentation(_pdf: File): Promise<CreatedPresentation> {
  await wait();
  const presenterToken = crypto.randomUUID();
  const joinCode = generateJoinCode();
  presentations.set(presenterToken, {
    state: "preparing",
    currentSlide: null,
    joinCode,
    slides: [],
  });
  return { presenterToken, joinCode };
}

// PUT /api/presenter/:presenterToken/slides/:slideNumber/images（#85）。slideNumber は 1 始まり
export async function putSlideImages(
  presenterToken: string,
  slideNumber: number,
  images: SlideImages,
): Promise<void> {
  await wait();
  const presentation = findPreparingOrThrow(presenterToken);
  presentation.slides[slideNumber - 1] = {
    thumbnailUrl: URL.createObjectURL(images.thumbnail),
    imageUrl: URL.createObjectURL(images.image),
    script: presentation.slides[slideNumber - 1]?.script ?? "",
  };
}

// GET /api/presenter/:presenterToken（#49）。見つからないとき（本物では 404）は null を返す
export async function getPresenterPresentation(
  presenterToken: string,
): Promise<PresenterPresentation | null> {
  await wait();
  const presentation = presentations.get(presenterToken);
  return presentation ? structuredClone(presentation) : null;
}

// PUT /api/presenter/:presenterToken/scripts/:slideNumber（#84）。slideNumber は 1 始まり
export async function putScript(
  presenterToken: string,
  slideNumber: number,
  script: string,
): Promise<void> {
  await wait();
  const slide = findPreparingOrThrow(presenterToken).slides[slideNumber - 1];
  if (!slide) throw new Error("slide_not_found");
  slide.script = script;
}

// POST /api/presenter/:presenterToken/start（#52）
export async function startPresentation(presenterToken: string): Promise<PresentationProgress> {
  await wait();
  const presentation = findPreparingOrThrow(presenterToken);
  presentation.state = "presenting";
  presentation.currentSlide = 1;
  return { state: presentation.state, currentSlide: presentation.currentSlide };
}
