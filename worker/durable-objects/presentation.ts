import { DurableObject } from "cloudflare:workers";
import type { ApiErrorCode } from "@shared/api-error";
import type { ServerMessage } from "@shared/messages";
import type { PresentationProgress } from "@shared/presentation";
import { addExclamationWords } from "../exclamation-words";
import type { Comment } from "../word-extraction";

const CONNECTION_KINDS = ["presenter", "screen", "join"] as const;
export type ConnectionKind = (typeof CONNECTION_KINDS)[number];

const CONNECTION_KIND_HEADER = "X-Connection-Kind";

// 1回の AI の呼び出しでまとめて渡すコメントの上限。超えた分は次の呼び出しに回す
const MAX_COMMENTS_PER_CALL = 10;

// 言葉を取り出すのを待っているコメント。言葉を保存して配ったら resolve を呼ぶ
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

// 画面が送ってきた同じ名前のヘッダーは上書きする
export function withConnectionKind(request: Request, kind: ConnectionKind): Request {
  const headers = new Headers(request.headers);
  headers.set(CONNECTION_KIND_HEADER, kind);
  return new Request(request, { headers });
}

export class Presentation extends DurableObject<Env> {
  // 待っているコメントはメモリに置く。どのコメントも、ルートからの呼び出しが終わらずに待っているので、
  // その間 Durable Object は止まらない
  private pendingComments: PendingComment[] = [];
  private extracting = false;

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

  // 文章付きの「！」の言葉を取り出して保存し、発表者用の接続に配る。発表ごとに AI の呼び出しを1本の列にし、
  // 呼び出している間に届いたコメントは、次の呼び出しでまとめて渡す。前の呼び出しで足した言葉は、次の呼び出しの一覧に入る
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
