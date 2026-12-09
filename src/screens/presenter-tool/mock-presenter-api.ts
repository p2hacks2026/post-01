// 発表者ツール画面が使う API と WebSocket の仮の実装。サーバー側（#49、#53、#54、#55、#67、#69、#86）が
// main に入るまで、メモリーの中で発表の状態を持ち、同じ形で応答と配信を返す。
// 型と関数の形は PR 109（#47）の shared/presentation.ts、shared/exclamation.ts、shared/messages.ts、
// shared/paths.ts、worker/routes/presenter.ts にそろえてある。
// 本物につなぐときは、型を @shared/ から import し、関数の中身を Hono RPC の呼び出しと WebSocket の接続に替える。
// 失敗したときは例外を投げる、という約束は本物でも守る。PresenterToolScreenContainer はこれを前提にしている
import type { ExclamationKindId } from "./mock-exclamation-kinds";
import { EXCLAMATION_KINDS } from "./mock-exclamation-kinds";

export type PresenterSlide = { thumbnailUrl: string; imageUrl: string; script: string };

export type PresenterPresentation = {
  state: "preparing" | "presenting" | "ended";
  currentSlide: number | null;
  joinCode: string;
  slides: PresenterSlide[];
};

export type Exclamation = {
  id: string;
  slideNumber: number;
  position: { x: number; y: number };
  kind: ExclamationKindId;
  text: string | null;
  username: string | null;
  sentAt: number;
};

export type ExclamationList = {
  exclamations: Exclamation[];
  timeOrigin: number | null;
};

// 経過時間の形は #69 で決まる。決まるまで、始めた時刻（計測していないときは null）を持つ形にしておく
export type PresenterTimer = { startedAt: number | null };

export type ServerMessage =
  | { type: "connected" }
  | { type: "snapshot"; state: PresenterPresentation["state"]; currentSlide: number | null }
  | { type: "state_changed"; state: PresenterPresentation["state"]; currentSlide: number | null }
  | { type: "current_slide_changed"; currentSlide: number }
  | { type: "exclamation_added"; exclamation: Exclamation }
  // #69 で決まるまでの仮のメッセージ
  | ({ type: "timer_changed" } & PresenterTimer);

export function joinPath(joinCode: string): string {
  return `/join/${joinCode}`;
}

const RESPONSE_DELAY_MS = 300;
const MOCK_EXCLAMATION_INTERVAL_MS = 5000;
const SLIDE_COUNT = 8;

function slideImageUrl(slideNumber: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="white"/><text x="800" y="500" font-size="200" text-anchor="middle" fill="#c4c4c4">${slideNumber}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const presentedAt = Date.now();

const presentation: PresenterPresentation = {
  state: "presenting",
  currentSlide: 1,
  joinCode: "ABC123",
  slides: Array.from({ length: SLIDE_COUNT }, (_, index) => ({
    thumbnailUrl: slideImageUrl(index + 1),
    imageUrl: slideImageUrl(index + 1),
    script: `${index + 1} 枚目の台本です。`,
  })),
};

const exclamations: Exclamation[] = [];
let timer: PresenterTimer = { startedAt: null };
const listeners = new Set<(message: ServerMessage) => void>();
let mockExclamationIntervalId: ReturnType<typeof setInterval> | undefined;

function respond<T>(value: T): Promise<T> {
  return new Promise((resolve) =>
    setTimeout(() => resolve(structuredClone(value)), RESPONSE_DELAY_MS),
  );
}

function broadcast(message: ServerMessage) {
  for (const listener of listeners) listener(structuredClone(message));
}

// 聴取者が「！」を送ったことにして、現在のスライドに「！」を足して配る
function addMockExclamation() {
  const index = exclamations.length;
  const exclamation: Exclamation = {
    id: crypto.randomUUID(),
    slideNumber: presentation.currentSlide!,
    position: { x: 0.5, y: 0.5 },
    kind: EXCLAMATION_KINDS[index % EXCLAMATION_KINDS.length]!.id,
    text: index % 3 === 0 ? null : `${index + 1} 件目の「！」`,
    username: index % 4 === 0 ? null : `聴取者${index + 1}`,
    sentAt: Date.now(),
  };
  exclamations.push(exclamation);
  broadcast({ type: "exclamation_added", exclamation });
}

export function getPresenterPresentation(_presenterToken: string): Promise<PresenterPresentation> {
  return respond(presentation);
}

export function getExclamations(_presenterToken: string): Promise<ExclamationList> {
  return respond({ exclamations, timeOrigin: presentedAt });
}

export function getTimer(_presenterToken: string): Promise<PresenterTimer> {
  return respond(timer);
}

export async function putCurrentSlide(
  _presenterToken: string,
  slideNumber: number,
): Promise<{ currentSlide: number }> {
  if (slideNumber < 1 || slideNumber > presentation.slides.length) {
    throw new Error("slide_not_found");
  }
  presentation.currentSlide = slideNumber;
  broadcast({ type: "current_slide_changed", currentSlide: slideNumber });
  return respond({ currentSlide: slideNumber });
}

export function startTimer(_presenterToken: string): Promise<PresenterTimer> {
  // 計測中にもう一度始める操作が届いたときの応答は #69 で決まる。仮に、始めた時刻を変えずに返す
  timer = { startedAt: timer.startedAt ?? Date.now() };
  broadcast({ type: "timer_changed", ...timer });
  return respond(timer);
}

export function resetTimer(_presenterToken: string): Promise<PresenterTimer> {
  timer = { startedAt: null };
  broadcast({ type: "timer_changed", ...timer });
  return respond(timer);
}

// onOpen は、つながるたび（つなぎ直したときも）に呼ぶ。戻り値の関数で接続を閉じる
export function connectPresenter(
  _presenterToken: string,
  handlers: { onOpen: () => void; onMessage: (message: ServerMessage) => void },
): () => void {
  const timeoutId = setTimeout(() => {
    listeners.add(handlers.onMessage);
    handlers.onOpen();
    handlers.onMessage({ type: "connected" });
    handlers.onMessage({
      type: "snapshot",
      state: presentation.state,
      currentSlide: presentation.currentSlide,
    });
    mockExclamationIntervalId ??= setInterval(addMockExclamation, MOCK_EXCLAMATION_INTERVAL_MS);
  }, RESPONSE_DELAY_MS);

  return () => {
    clearTimeout(timeoutId);
    listeners.delete(handlers.onMessage);
    if (listeners.size === 0) {
      clearInterval(mockExclamationIntervalId);
      mockExclamationIntervalId = undefined;
    }
  };
}
