import type { ServerMessage } from "@shared/messages";

export type ConnectionStatus = "connecting" | "open" | "reconnecting";

export type ConnectionHandlers = {
  onOpen: (isReconnect: boolean) => void;
  onMessage: (message: ServerMessage) => void;
  onStatusChange: (status: ConnectionStatus) => void;
};

type Socket = Pick<WebSocket, "onopen" | "onmessage" | "onclose" | "close" | "send">;

export type ConnectionOptions = {
  createSocket?: (url: string) => Socket;
  random?: () => number;
};

export type Connection = {
  close: () => void;
  check: () => void;
};

const FIRST_DELAY_MS = 1000;
const MAX_DELAY_MS = 5000;
const PING_INTERVAL_MS = 5000;

// 上限を超えないよう、ゆらぎは短くする向きにだけ付ける
export function reconnectDelay(attempt: number, random: number): number {
  return Math.min(FIRST_DELAY_MS * 2 ** attempt, MAX_DELAY_MS) * (1 - random / 4);
}

export function openConnection(
  url: string,
  handlers: ConnectionHandlers,
  { createSocket = (url) => new WebSocket(url), random = Math.random }: ConnectionOptions = {},
): Connection {
  let socket: Socket;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let pingId: ReturnType<typeof setTimeout> | undefined;
  let waitingReply = false;
  let attempt = 0;
  let hasOpened = false;
  let closed = false;

  function reconnectLater() {
    handlers.onStatusChange("reconnecting");
    timeoutId = setTimeout(connect, reconnectDelay(attempt, random()));
    attempt++;
  }

  function stopPing() {
    clearTimeout(pingId);
    pingId = undefined;
  }

  function schedulePing() {
    clearTimeout(pingId);
    pingId = setTimeout(ping, PING_INTERVAL_MS);
  }

  function sendPing() {
    waitingReply = true;
    socket.send("ping");
    schedulePing();
  }

  // close が届かない切断に気付くため、次の ping までに何も届かなければ待たずに閉じる
  function ping() {
    if (!waitingReply) {
      sendPing();
      return;
    }
    stopPing();
    socket.onopen = null;
    socket.onmessage = null;
    socket.onclose = null;
    socket.close();
    reconnectLater();
  }

  function connect() {
    socket = createSocket(url);
    socket.onopen = () => {
      attempt = 0;
      waitingReply = false;
      schedulePing();
      handlers.onStatusChange("open");
      handlers.onOpen(hasOpened);
      hasOpened = true;
    };
    socket.onmessage = (event) => {
      waitingReply = false;
      if (typeof event.data !== "string" || event.data === "pong") return;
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
      stopPing();
      reconnectLater();
    };
  }

  handlers.onStatusChange("connecting");
  connect();

  return {
    close: () => {
      closed = true;
      clearTimeout(timeoutId);
      stopPing();
      socket.close();
    },
    // 返事を待っている ping があるときは、その判定を延ばさない
    check: () => {
      if (pingId === undefined || waitingReply) return;
      sendPing();
    },
  };
}
