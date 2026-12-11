import type { ServerMessage } from "@shared/messages";
import { expect, test } from "vitest";
import { type ConnectionListener, createConnectionListeners } from "./connection-listeners";

function recorder() {
  const opens: boolean[] = [];
  const messages: ServerMessage[] = [];
  const listener: ConnectionListener = {
    onOpen: (isReconnect) => opens.push(isReconnect),
    onMessage: (message) => messages.push(message),
  };
  return { opens, messages, listener };
}

const slideChanged = (currentSlide: number): ServerMessage => ({
  type: "current_slide_changed",
  currentSlide,
});

test("つないだことと届いたメッセージを、受け取っている部品のすべてに渡す", () => {
  const listeners = createConnectionListeners();
  const first = recorder();
  const second = recorder();
  listeners.listen(first.listener);
  listeners.listen(second.listener);

  listeners.onOpen(true);
  listeners.onMessage(slideChanged(2));

  for (const { opens, messages } of [first, second]) {
    expect(opens).toEqual([true]);
    expect(messages).toEqual([slideChanged(2)]);
  }
});

test("あとから受け取り始めた部品には、それより後のメッセージだけを渡す", () => {
  const listeners = createConnectionListeners();
  listeners.onOpen(false);
  listeners.onMessage(slideChanged(1));

  const late = recorder();
  listeners.listen(late.listener);
  listeners.onMessage(slideChanged(2));

  expect(late.opens).toEqual([]);
  expect(late.messages).toEqual([slideChanged(2)]);
});

test("受け取るのをやめた部品には、そのあとのメッセージを渡さない", () => {
  const listeners = createConnectionListeners();
  const stopped = recorder();
  const kept = recorder();
  const stop = listeners.listen(stopped.listener);
  listeners.listen(kept.listener);

  stop();
  listeners.onOpen(true);
  listeners.onMessage(slideChanged(2));

  expect(stopped.opens).toEqual([]);
  expect(stopped.messages).toEqual([]);
  expect(kept.messages).toEqual([slideChanged(2)]);
});
