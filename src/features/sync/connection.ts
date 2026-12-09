import type { ServerMessage } from "@shared/messages";

export type ConnectionStatus = "connecting" | "open" | "reconnecting";

export type ConnectionHandlers = {
  onOpen: (isReconnect: boolean) => void;
  onMessage: (message: ServerMessage) => void;
  onStatusChange: (status: ConnectionStatus) => void;
};

type Socket = Pick<WebSocket, "onopen" | "onmessage" | "onclose" | "close">;

export type ConnectionOptions = {
  createSocket?: (url: string) => Socket;
  random?: () => number;
};

const FIRST_DELAY_MS = 1000;
const MAX_DELAY_MS = 5000;

// 上限を超えないよう、ゆらぎは短くする向きにだけ付ける
export function reconnectDelay(attempt: number, random: number): number {
  return Math.min(FIRST_DELAY_MS * 2 ** attempt, MAX_DELAY_MS) * (1 - random / 4);
}

export function openConnection(
  url: string,
  handlers: ConnectionHandlers,
  { createSocket = (url) => new WebSocket(url), random = Math.random }: ConnectionOptions = {},
): () => void {
  let socket: Socket;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let attempt = 0;
  let hasOpened = false;
  let closed = false;

  function connect() {
    socket = createSocket(url);
    socket.onopen = () => {
      attempt = 0;
      handlers.onStatusChange("open");
      handlers.onOpen(hasOpened);
      hasOpened = true;
    };
    socket.onmessage = (event) => {
      if (typeof event.data !== "string") return;
      let message: ServerMessage;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      handlers.onMessage(message);
    };
    socket.onclose = () => {
      if (closed) return;
      handlers.onStatusChange("reconnecting");
      timeoutId = setTimeout(connect, reconnectDelay(attempt, random()));
      attempt++;
    };
  }

  handlers.onStatusChange("connecting");
  connect();

  return () => {
    closed = true;
    clearTimeout(timeoutId);
    socket.close();
  };
}
