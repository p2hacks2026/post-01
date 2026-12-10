import { useMemo, useState } from "react";
import type { ConnectionStatus } from "./connection";
import { type ConnectionListener, createConnectionListeners } from "./connection-listeners";
import type { PresentationTarget } from "./presentation-connection";
import { usePresentationConnection } from "./usePresentationConnection";

export type SharedPresentationConnection = {
  status: ConnectionStatus;
  listen: (listener: ConnectionListener) => () => void;
};

// あとから表示された部品も listen で同じ接続のメッセージを受け取れる
export function useSharedPresentationConnection(
  target: PresentationTarget,
): SharedPresentationConnection {
  const [listeners] = useState(createConnectionListeners);
  const status = usePresentationConnection(target, listeners);
  return useMemo(() => ({ status, listen: listeners.listen }), [status, listeners]);
}
