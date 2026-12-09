import { DurableObject } from "cloudflare:workers";
import type { ApiErrorCode } from "@shared/api-error";
import type { ServerMessage } from "@shared/messages";
import type { PresentationProgress } from "@shared/presentation";

const CONNECTION_KINDS = ["presenter", "screen", "join"] as const;
export type ConnectionKind = (typeof CONNECTION_KINDS)[number];

const CONNECTION_KIND_HEADER = "X-Connection-Kind";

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

// 画面が送ってきた同じ名前のヘッダーは上書きする
export function withConnectionKind(request: Request, kind: ConnectionKind): Request {
  const headers = new Headers(request.headers);
  headers.set(CONNECTION_KIND_HEADER, kind);
  return new Request(request, { headers });
}

export class Presentation extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS progress (id INTEGER PRIMARY KEY CHECK (id = 1), value TEXT NOT NULL)",
    );
  }

  override async fetch(request: Request): Promise<Response> {
    const kind = request.headers.get(CONNECTION_KIND_HEADER);
    if (!isConnectionKind(kind)) throw new Error("invalid connection kind");
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [kind]);
    const { state, currentSlide } = this.getProgress();
    send(server, { type: "snapshot", state, currentSlide });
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
    if (progress.state !== "preparing") return { ok: false, error: "invalid_state" };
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
    const { state, currentSlide } = next;
    this.broadcast({ type: "state_changed", state, currentSlide });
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
