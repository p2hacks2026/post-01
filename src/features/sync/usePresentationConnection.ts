import type { ServerMessage } from "@shared/messages";
import { useEffect, useEffectEvent, useState } from "react";
import type { ConnectionStatus } from "./connection";
import { connectPresentation, type PresentationTarget } from "./presentation-connection";

export function usePresentationConnection(
  target: PresentationTarget,
  handlers: {
    onOpen: (isReconnect: boolean) => void;
    onMessage: (message: ServerMessage) => void;
  },
): ConnectionStatus {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const onOpen = useEffectEvent(handlers.onOpen);
  const onMessage = useEffectEvent(handlers.onMessage);
  // 描画のたびに target のオブジェクトが替わっても、つなぎ直さないよう文字列で持つ
  const { kind } = target;
  const key = kind === "presenter" ? target.presenterToken : target.joinCode;

  useEffect(
    () =>
      connectPresentation(
        kind === "presenter" ? { kind, presenterToken: key } : { kind, joinCode: key },
        {
          onOpen: (isReconnect) => onOpen(isReconnect),
          onMessage: (message) => onMessage(message),
          onStatusChange: setStatus,
        },
      ),
    [kind, key],
  );

  return status;
}
