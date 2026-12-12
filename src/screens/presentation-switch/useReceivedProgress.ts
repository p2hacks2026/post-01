import type { DeliveredProgress } from "@shared/messages";
import { useEffect, useState } from "react";
import type { SharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { progressAfter } from "./presentation-progress";

export function useReceivedProgress({
  listen,
}: SharedPresentationConnection): DeliveredProgress | null {
  const [received, setReceived] = useState<DeliveredProgress | null>(null);

  useEffect(
    () =>
      listen({
        onOpen: () => {},
        onMessage: (message) => setReceived((previous) => progressAfter(previous, message)),
      }),
    [listen],
  );

  return received;
}
