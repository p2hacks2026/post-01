import { DurableObject } from "cloudflare:workers";
import type { ServerMessage } from "@shared/messages";
import type { PresentationProgress } from "@shared/presentation";

const CONNECTION_KINDS = ["presenter", "screen", "join"] as const;
export type ConnectionKind = (typeof CONNECTION_KINDS)[number];

const CONNECTION_KIND_HEADER = "X-Connection-Kind";

export type Progress = PresentationProgress & {
  maxShownSlide: number;
  startedAt: number | null;
  timerStartedAt: number | null;
};

const PREPARING: Progress = {
  state: "preparing",
  currentSlide: null,
  maxShownSlide: 0,
  startedAt: null,
  timerStartedAt: null,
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

  async fetch(request: Request): Promise<Response> {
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
}

function isConnectionKind(value: string | null): value is ConnectionKind {
  return CONNECTION_KINDS.some((kind) => kind === value);
}

function send(ws: WebSocket, message: ServerMessage) {
  ws.send(JSON.stringify(message));
}
