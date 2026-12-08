import { DurableObject } from "cloudflare:workers";
import type { ServerMessage } from "../../shared/messages";

export class Presentation extends DurableObject<Env> {
  async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    send(server, { type: "connected" });
    return new Response(null, { status: 101, webSocket: client });
  }
}

function send(ws: WebSocket, message: ServerMessage) {
  ws.send(JSON.stringify(message));
}
