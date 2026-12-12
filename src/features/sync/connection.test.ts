import type { ServerMessage } from "@shared/messages";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { type ConnectionStatus, openConnection, reconnectDelay } from "./connection";

class FakeSocket {
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: (() => void) | null = null;
  close = vi.fn<() => void>();
  send = vi.fn<(data: string) => void>();

  open() {
    this.onopen?.();
  }

  receive(data: unknown) {
    this.onmessage?.({ data });
  }

  drop() {
    this.onclose?.();
  }
}

function setup() {
  const sockets: FakeSocket[] = [];
  const opens: boolean[] = [];
  const messages: ServerMessage[] = [];
  const statuses: ConnectionStatus[] = [];
  const { close, check } = openConnection(
    "ws://example.com/ws",
    {
      onOpen: (isReconnect) => opens.push(isReconnect),
      onMessage: (message) => messages.push(message),
      onStatusChange: (status) => statuses.push(status),
    },
    {
      createSocket: () => {
        const socket = new FakeSocket();
        sockets.push(socket);
        return socket as unknown as WebSocket;
      },
      random: () => 0,
    },
  );
  const latest = () => sockets.at(-1)!;
  return { sockets, opens, messages, statuses, close, check, latest };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("reconnectDelay", () => {
  test("1回目は1秒で、回数ごとに倍になる", () => {
    expect(reconnectDelay(0, 0)).toBe(1000);
    expect(reconnectDelay(2, 0)).toBe(4000);
  });

  test("倍にすると5秒を超えるとき5秒になる", () => {
    expect(reconnectDelay(3, 0)).toBe(5000);
  });

  test("ゆらぎは間隔を短くする向きにだけ付く", () => {
    expect(reconnectDelay(3, 0.99)).toBeGreaterThan(3750);
    expect(reconnectDelay(3, 0.99)).toBeLessThan(5000);
  });
});

describe("openConnection", () => {
  test("最初に開いたとき onOpen に false を渡し、状態を open にする", () => {
    const { opens, statuses, latest } = setup();
    expect(statuses).toEqual(["connecting"]);
    latest().open();
    expect(opens).toEqual([false]);
    expect(statuses).toEqual(["connecting", "open"]);
  });

  test("切れたとき reconnecting にし、1秒後につなぎ直す", () => {
    const { sockets, statuses, latest } = setup();
    latest().open();
    latest().drop();
    expect(statuses.at(-1)).toBe("reconnecting");
    vi.advanceTimersByTime(999);
    expect(sockets).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(2);
  });

  test("つなぎ直して開いたとき onOpen に true を渡す", () => {
    const { opens, statuses, latest } = setup();
    latest().open();
    latest().drop();
    vi.advanceTimersByTime(1000);
    latest().open();
    expect(opens).toEqual([false, true]);
    expect(statuses.at(-1)).toBe("open");
  });

  test("つなぎ直しに失敗し続けると間隔が延び、開いたあとは1秒に戻る", () => {
    const { sockets, latest } = setup();
    latest().drop();
    vi.advanceTimersByTime(1000);
    latest().drop();
    vi.advanceTimersByTime(1999);
    expect(sockets).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(3);

    latest().open();
    latest().drop();
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(4);
  });

  test("最初の接続が開かずに切れたときもつなぎ直し、開いたとき onOpen に false を渡す", () => {
    const { sockets, opens, statuses, latest } = setup();
    latest().drop();
    expect(statuses).toEqual(["connecting", "reconnecting"]);
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(2);
    latest().open();
    expect(opens).toEqual([false]);
  });

  test("届いた JSON をメッセージとして渡す", () => {
    const { messages, latest } = setup();
    latest().open();
    latest().receive(JSON.stringify({ type: "current_slide_changed", currentSlide: 3 }));
    expect(messages).toEqual([{ type: "current_slide_changed", currentSlide: 3 }]);
  });

  test("JSON でないメッセージは捨て、そのあとのメッセージは渡す", () => {
    const { messages, latest } = setup();
    latest().open();
    latest().receive("not json");
    latest().receive(JSON.stringify({ type: "current_slide_changed", currentSlide: 1 }));
    expect(messages).toEqual([{ type: "current_slide_changed", currentSlide: 1 }]);
  });

  test("閉じたとき接続を閉じ、そのあと切れてもつなぎ直さない", () => {
    const { sockets, statuses, close, latest } = setup();
    latest().open();
    close();
    expect(latest().close).toHaveBeenCalled();
    latest().drop();
    vi.advanceTimersByTime(10000);
    expect(sockets).toHaveLength(1);
    expect(statuses.at(-1)).toBe("open");
  });

  test("つなぎ直しを待っている間に閉じたとき、つなぎ直さない", () => {
    const { sockets, close, latest } = setup();
    latest().open();
    latest().drop();
    close();
    vi.advanceTimersByTime(10000);
    expect(sockets).toHaveLength(1);
  });

  test("開く前に閉じたとき、つなぎ直さない", () => {
    const { sockets, close, latest } = setup();
    close();
    latest().drop();
    vi.advanceTimersByTime(10000);
    expect(sockets).toHaveLength(1);
  });
});

describe("ping", () => {
  test("開いてから5秒ごとに ping を送る", () => {
    const { latest } = setup();
    latest().open();
    vi.advanceTimersByTime(4999);
    expect(latest().send).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(latest().send).toHaveBeenCalledWith("ping");
    latest().receive("pong");
    vi.advanceTimersByTime(5000);
    expect(latest().send).toHaveBeenCalledTimes(2);
  });

  test("ping のあと次の ping までに何も届かなければ、閉じて reconnecting にし、1秒後につなぎ直す", () => {
    const { sockets, statuses, latest } = setup();
    latest().open();
    vi.advanceTimersByTime(5000);
    vi.advanceTimersByTime(4999);
    expect(sockets[0]!.close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(sockets[0]!.close).toHaveBeenCalled();
    expect(statuses.at(-1)).toBe("reconnecting");
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(2);
  });

  test("ping のあと pong でないメッセージが届いても、つなぎ直さない", () => {
    const { sockets, latest } = setup();
    latest().open();
    vi.advanceTimersByTime(5000);
    latest().receive(JSON.stringify({ type: "current_slide_changed", currentSlide: 2 }));
    vi.advanceTimersByTime(5000);
    expect(latest().close).not.toHaveBeenCalled();
    expect(latest().send).toHaveBeenCalledTimes(2);
    expect(sockets).toHaveLength(1);
  });

  test("pong は onMessage に渡さない", () => {
    const { messages, latest } = setup();
    latest().open();
    latest().receive("pong");
    expect(messages).toEqual([]);
  });

  test("返事がなくて閉じた接続に、あとから close が届いても、つなぎ直しを重ねない", () => {
    const { sockets } = setup();
    sockets[0]!.open();
    vi.advanceTimersByTime(10000);
    sockets[0]!.drop();
    vi.advanceTimersByTime(10000);
    expect(sockets).toHaveLength(2);
  });

  test("返事がなくてつなぎ直したあと、新しい接続の最初の ping では閉じない", () => {
    const { latest } = setup();
    latest().open();
    vi.advanceTimersByTime(10000);
    vi.advanceTimersByTime(1000);
    latest().open();
    vi.advanceTimersByTime(5000);
    expect(latest().send).toHaveBeenCalledWith("ping");
    expect(latest().close).not.toHaveBeenCalled();
  });

  test("閉じたあとは ping を送らない", () => {
    const { close, latest } = setup();
    latest().open();
    close();
    vi.advanceTimersByTime(10000);
    expect(latest().send).not.toHaveBeenCalled();
  });
});

describe("check", () => {
  test("ping をすぐに送り、そこから5秒のうちに何も届かなければ閉じる", () => {
    const { check, latest } = setup();
    latest().open();
    vi.advanceTimersByTime(3000);
    check();
    expect(latest().send).toHaveBeenCalledWith("ping");
    vi.advanceTimersByTime(4999);
    expect(latest().close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(latest().close).toHaveBeenCalled();
  });

  test("返事を待っている ping があるときは ping を送らず、判定も延ばさない", () => {
    const { check, latest } = setup();
    latest().open();
    vi.advanceTimersByTime(5000);
    vi.advanceTimersByTime(2000);
    check();
    expect(latest().send).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(3000);
    expect(latest().close).toHaveBeenCalled();
  });

  test("開く前と、つなぎ直しを待っている間は ping を送らない", () => {
    const { check, latest } = setup();
    check();
    expect(latest().send).not.toHaveBeenCalled();
    latest().open();
    latest().drop();
    check();
    expect(latest().send).not.toHaveBeenCalled();
  });
});
