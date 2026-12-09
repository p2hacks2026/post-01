import type { PresentationState } from "@shared/presentation";
import { useState } from "react";
import type { PresentationTarget } from "../../features/sync/presentation-connection";
import { usePresentationConnection } from "../../features/sync/usePresentationConnection";

// WebSocket のメッセージが届くまでは発表を引いたときの状態を使い、届いたあとはメッセージの状態だけを使う。
// 発表を引く応答がメッセージより後に届いても、古い状態に戻さない
export function usePresentationState(
  target: PresentationTarget,
  initialState: PresentationState,
): PresentationState {
  const [received, setReceived] = useState<PresentationState | null>(null);

  usePresentationConnection(target, {
    onOpen: () => {},
    onMessage: (message) => {
      if (message.type === "snapshot" || message.type === "state_changed") {
        setReceived(message.state);
      }
    },
  });

  return received ?? initialState;
}
