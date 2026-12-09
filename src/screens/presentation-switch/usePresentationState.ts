import type { PresentationState } from "@shared/presentation";
import { useState } from "react";
import type { ConnectionStatus } from "../../features/sync/connection";
import type { PresentationTarget } from "../../features/sync/presentation-connection";
import { usePresentationConnection } from "../../features/sync/usePresentationConnection";

// メッセージが届くまでは発表を引いたときの状態を使い、届いたあとはメッセージの状態だけを使う
export function usePresentationState(
  target: PresentationTarget,
  initialState: PresentationState,
): { state: PresentationState; status: ConnectionStatus } {
  const [received, setReceived] = useState<PresentationState | null>(null);

  const status = usePresentationConnection(target, {
    onOpen: () => {},
    onMessage: (message) => {
      if (message.type === "snapshot" || message.type === "state_changed") {
        setReceived(message.state);
      }
    },
  });

  return { state: received ?? initialState, status };
}
