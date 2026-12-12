import { DurableObject } from "cloudflare:workers";
import type { ApiErrorCode } from "@shared/api-error";
import { AUDIENCE_REQUEST_WINDOW_MS, AUDIENCE_REQUESTS_PER_WINDOW } from "@shared/limits";
import type { ServerMessage } from "@shared/messages";
import type { PresentationProgress } from "@shared/presentation";
import { addExclamationWords } from "../exclamation-words";
import type { Comment } from "../word-extraction";

const CONNECTION_KINDS = ["presenter", "screen", "join"] as const;
export type ConnectionKind = (typeof CONNECTION_KINDS)[number];

const CONNECTION_KIND_HEADER = "X-Connection-Kind";

const MAX_COMMENTS_PER_CALL = 10;

type PendingComment = Comment & { resolve: () => void; reject: (error: unknown) => void };

export type Progress = PresentationProgress & {
  maxShownSlide: number;
  startedAt: number | null;
  timerStartedAt: number | null;
  endedAt: number | null;
};

export type ChangeResult<E extends ApiErrorCode> =
  | { ok: true; progress: PresentationProgress }
  | { ok: false; error: E };

const PREPARING: Progress = {
  state: "preparing",
  currentSlide: null,
  maxShownSlide: 0,
  startedAt: null,
  timerStartedAt: null,
  endedAt: null,
};

// 最初の呼び出しが海外から来ても北東アジアに作る
export function presentationStub(env: Env, presentationId: string) {
  return env.PRESENTATION.getByName(presentationId, { locationHint: "apac-ne" });
}

// 画面が送ってきた同じ名前のヘッダーは上書きする
export function withConnectionKind(request: Request, kind: ConnectionKind): Request {
  const headers = new Headers(request.headers);
  headers.set(CONNECTION_KIND_HEADER, kind);
  return new Request(request, { headers });
}

export class Presentation extends DurableObject<Env> {
  private pendingComments: PendingComment[] = [];
  private extracting = false;
  // 回数を数える相手ごとの、直近の時間枠に受け付けた時刻
  private audienceRequests = new Map<string, number[]>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Durable Object を起こさずに返す
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS progress (id INTEGER PRIMARY KEY CHECK (id = 1), value TEXT NOT NULL)",
    );
  }

  override async fetch(request: Request): Promise<Response> {
    const kind = request.headers.get(CONNECTION_KIND_HEADER);
    if (!isConnectionKind(kind)) throw new Error("invalid connection kind");
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [kind]);
    const { state, currentSlide, startedAt } = this.getProgress();
    send(server, { type: "snapshot", state, currentSlide, startedAt });
    return new Response(null, { status: 101, webSocket: client });
  }

  getProgress(): Progress {
    const rows = this.ctx.storage.sql
      .exec<{ value: string }>("SELECT value FROM progress WHERE id = 1")
      .toArray();
    const row = rows[0];
    if (!row) return { ...PREPARING };
    return { ...PREPARING, ...(JSON.parse(row.value) as Partial<Progress>) };
  }

  start(): ChangeResult<"invalid_state"> {
    const progress = this.getProgress();
    // 準備に戻した発表は resume で続きから入るので、ここでは受け付けない
    if (progress.state !== "preparing" || progress.startedAt !== null) {
      return { ok: false, error: "invalid_state" };
    }
    return this.changeState({
      ...progress,
      state: "presenting",
      currentSlide: 1,
      maxShownSlide: 1,
      startedAt: Date.now(),
    });
  }

  end(): ChangeResult<"invalid_state"> {
    const progress = this.getProgress();
    if (progress.state !== "presenting") return { ok: false, error: "invalid_state" };
    return this.changeState({ ...progress, state: "ended", endedAt: Date.now() });
  }

  prepare(): ChangeResult<"invalid_state"> {
    const progress = this.getProgress();
    if (progress.state !== "presenting") return { ok: false, error: "invalid_state" };
    return this.changeState({ ...progress, state: "preparing" });
  }

  // 最後に出していたスライドから続け、経過時間は0:00に戻す
  resume(): ChangeResult<"invalid_state"> {
    const progress = this.getProgress();
    const started = progress.state === "preparing" && progress.startedAt !== null;
    if (!started && progress.state !== "ended") return { ok: false, error: "invalid_state" };
    const result = this.changeState({
      ...progress,
      state: "presenting",
      startedAt: Date.now(),
      timerStartedAt: null,
      endedAt: null,
    });
    this.broadcast({ type: "timer_changed", timerStartedAt: null }, ["presenter"]);
    return result;
  }

  // 準備中の画面は現在のスライドを使わないので、配らない
  fitSlides(pageCount: number): ChangeResult<never> {
    const progress = this.getProgress();
    const currentSlide =
      progress.currentSlide === null ? null : Math.min(progress.currentSlide, pageCount);
    const maxShownSlide = Math.min(progress.maxShownSlide, pageCount);
    if (currentSlide !== progress.currentSlide || maxShownSlide !== progress.maxShownSlide) {
      this.saveProgress({ ...progress, currentSlide, maxShownSlide });
    }
    return { ok: true, progress: { state: progress.state, currentSlide } };
  }

  switchSlide(
    slideNumber: number,
    pageCount: number,
  ): ChangeResult<"invalid_state" | "slide_not_found"> {
    const progress = this.getProgress();
    if (progress.state !== "presenting") return { ok: false, error: "invalid_state" };
    if (slideNumber > pageCount) return { ok: false, error: "slide_not_found" };
    const maxShownSlide = Math.max(progress.maxShownSlide, slideNumber);
    this.saveProgress({ ...progress, currentSlide: slideNumber, maxShownSlide });
    this.broadcast({ type: "current_slide_changed", currentSlide: slideNumber });
    return { ok: true, progress: { state: progress.state, currentSlide: slideNumber } };
  }

  startTimer(now: number): ChangeResult<"invalid_state"> {
    const progress = this.getProgress();
    if (progress.state !== "presenting" || progress.timerStartedAt !== null) {
      return { ok: false, error: "invalid_state" };
    }
    return this.changeTimer({ ...progress, timerStartedAt: now });
  }

  resetTimer(): ChangeResult<"invalid_state"> {
    const progress = this.getProgress();
    if (progress.state !== "presenting") return { ok: false, error: "invalid_state" };
    return this.changeTimer({ ...progress, timerStartedAt: null });
  }

  // 発表中なら、key が直近の時間枠に送った回数を数え、上限に達していれば数えずに断る
  // 数はメモリーにだけ置き、Durable Object が休止すると消える
  admitAudience(key: string, now: number): { progress: Progress; limited: boolean } {
    const progress = this.getProgress();
    if (progress.state !== "presenting") return { progress, limited: false };
    const since = now - AUDIENCE_REQUEST_WINDOW_MS;
    for (const [other, times] of this.audienceRequests) {
      const recent = times.filter((time) => time > since);
      if (recent.length === 0) this.audienceRequests.delete(other);
      else this.audienceRequests.set(other, recent);
    }
    const recent = this.audienceRequests.get(key) ?? [];
    if (recent.length >= AUDIENCE_REQUESTS_PER_WINDOW) return { progress, limited: true };
    this.audienceRequests.set(key, [...recent, now]);
    return { progress, limited: false };
  }

  // AI の呼び出しは1本の列にし、呼び出している間に届いたコメントは次の呼び出しでまとめて渡す
  addExclamationWords(presentationId: string, comment: Comment): Promise<void> {
    const done = new Promise<void>((resolve, reject) => {
      this.pendingComments.push({ ...comment, resolve, reject });
    });
    if (!this.extracting) void this.extractPendingWords(presentationId);
    return done;
  }

  private async extractPendingWords(presentationId: string): Promise<void> {
    this.extracting = true;
    try {
      while (this.pendingComments.length > 0) {
        const batch = this.pendingComments.splice(0, MAX_COMMENTS_PER_CALL);
        try {
          const saved = await addExclamationWords(this.env, presentationId, batch);
          for (const words of saved) {
            this.broadcast({ type: "exclamation_words_added", ...words }, ["presenter"]);
          }
          for (const { resolve } of batch) resolve();
        } catch (error) {
          for (const { reject } of batch) reject(error);
        }
      }
    } finally {
      this.extracting = false;
    }
  }

  broadcast(message: ServerMessage, kinds: readonly ConnectionKind[] = CONNECTION_KINDS): void {
    for (const kind of kinds) {
      for (const ws of this.ctx.getWebSockets(kind)) {
        // 閉じかけの接続への send は例外を投げるので、ほかの接続への配信を止めない
        try {
          send(ws, message);
        } catch {}
      }
    }
  }

  private changeState(next: Progress): ChangeResult<never> {
    this.saveProgress(next);
    const { state, currentSlide, startedAt } = next;
    this.broadcast({ type: "state_changed", state, currentSlide, startedAt });
    return { ok: true, progress: { state, currentSlide } };
  }

  private changeTimer(next: Progress): ChangeResult<never> {
    this.saveProgress(next);
    this.broadcast({ type: "timer_changed", timerStartedAt: next.timerStartedAt }, ["presenter"]);
    const { state, currentSlide } = next;
    return { ok: true, progress: { state, currentSlide } };
  }

  private saveProgress(progress: Progress): void {
    this.ctx.storage.sql.exec(
      "INSERT INTO progress (id, value) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET value = excluded.value",
      JSON.stringify(progress),
    );
  }
}

function isConnectionKind(value: string | null): value is ConnectionKind {
  return CONNECTION_KINDS.some((kind) => kind === value);
}

function send(ws: WebSocket, message: ServerMessage) {
  ws.send(JSON.stringify(message));
}
