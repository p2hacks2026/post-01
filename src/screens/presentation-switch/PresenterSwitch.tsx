import type { PresenterPresentation } from "@shared/presentation";
import { useEffect, useState } from "react";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { useSharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { clearHandover, handoverFor } from "../presentation-setup/handover";
import { PresentationSetupScreenContainer } from "../presentation-setup/PresentationSetupScreenContainer";
import { PresenterToolScreenContainer } from "../presenter-tool/PresenterToolScreenContainer";
import { ReviewScreenContainer } from "../review/ReviewScreenContainer";
import { LookupFallback } from "./LookupFallback";
import { presenterScreenFor } from "./screen-for-state";
import { usePresenterPresentation } from "./usePresenterPresentation";
import { useReceivedProgress } from "./useReceivedProgress";

export function PresenterSwitch({ presenterToken }: { presenterToken: string }) {
  const lookup = usePresenterPresentation(
    presenterToken,
    handoverFor(presenterToken)?.presentation,
  );
  useEffect(clearHandover, [presenterToken]);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  return <ByState presenterToken={presenterToken} presentation={lookup.presentation} />;
}

function ByState({
  presenterToken,
  presentation,
}: {
  presenterToken: string;
  presentation: PresenterPresentation;
}) {
  const connection = useSharedPresentationConnection({ kind: "presenter", presenterToken });
  const { state } = useReceivedProgress(connection) ?? presentation;
  const { status } = connection;
  // 開始の確認で発表画面を開けなかったことを、発表者ツール画面に替わったあとに出すので、ここで持つ
  const [displayOpenFailed, setDisplayOpenFailed] = useState(false);
  const onDisplayOpen = (opened: boolean) => setDisplayOpenFailed(!opened);
  // 開いたときに引いた発表は、状態が変わるまでは振り返り画面でも使える。発表に戻ったあとの終了では時刻が古い
  const [stateChanged, setStateChanged] = useState(false);
  if (!stateChanged && state !== presentation.state) setStateChanged(true);
  // 発表者ツール画面は自分で WebSocket につないで切れたことを出すので、それ以外の画面のときだけここで出す
  switch (presenterScreenFor(state)) {
    case "presentation-setup":
      return (
        <>
          <ConnectionLostNotice status={status} />
          <PresentationSetupScreenContainer
            view="prepared"
            presenterToken={presenterToken}
            presentation={presentation}
            onDisplayOpen={onDisplayOpen}
          />
        </>
      );
    case "presenter-tool":
      return (
        <PresenterToolScreenContainer
          presenterToken={presenterToken}
          displayOpenFailed={displayOpenFailed}
          onDisplayOpen={onDisplayOpen}
        />
      );
    case "review":
      return (
        <>
          <ConnectionLostNotice status={status} />
          <ReviewScreenContainer
            view="presenter"
            presenterToken={presenterToken}
            openedPresentation={stateChanged ? null : presentation}
          />
        </>
      );
  }
}
