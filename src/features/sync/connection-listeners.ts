import type { ServerMessage } from "@shared/messages";
import type { ConnectionHandlers } from "./connection";

export type ConnectionListener = Pick<ConnectionHandlers, "onOpen" | "onMessage">;

export type ConnectionListeners = ConnectionListener & {
  listen: (listener: ConnectionListener) => () => void;
};

export function createConnectionListeners(): ConnectionListeners {
  const listeners = new Set<ConnectionListener>();
  return {
    listen: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onOpen: (isReconnect: boolean) => {
      for (const listener of listeners) listener.onOpen(isReconnect);
    },
    onMessage: (message: ServerMessage) => {
      for (const listener of listeners) listener.onMessage(message);
    },
  };
}
