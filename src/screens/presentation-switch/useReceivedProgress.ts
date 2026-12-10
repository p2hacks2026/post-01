import type { PresentationProgress } from "@shared/presentation";
import { useEffect, useState } from "react";
import type { SharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { progressAfter } from "./presentation-progress";

// メッセージが届くまでは null を返すので、呼び出し側は発表を引いた応答の値を使う
export function useReceivedProgress({
  listen,
}: SharedPresentationConnection): PresentationProgress | null {
  const [received, setReceived] = useState<PresentationProgress | null>(null);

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
