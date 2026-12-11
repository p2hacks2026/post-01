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
  return (
    <ByState
      presenterToken={presenterToken}
      presentation={lookup.presentation}
      reload={lookup.reload}
      reloadFailed={lookup.reloadFailed}
    />
  );
}

function ByState({
  presenterToken,
  presentation,
  reload,
  reloadFailed,
}: {
  presenterToken: string;
  presentation: PresenterPresentation;
  reload: () => void;
  reloadFailed: boolean;
}) {
  const connection = useSharedPresentationConnection({ kind: "presenter", presenterToken });
  const { state } = useReceivedProgress(connection) ?? presentation;
  const { status } = connection;
  // 開始か発表に戻るときに発表画面を開けなかったことを、発表者ツール画面に替わったあとに出すので、ここで持つ
  const [displayOpenFailed, setDisplayOpenFailed] = useState(false);
  const onDisplayOpen = (opened: boolean) => setDisplayOpenFailed(!opened);

  // 台本や「！」の有無は状態が変わる間にも変わるので、引いた発表の状態が届いた状態と違う間は、どちらが変わっても引き直す
  const loadedState = presentation.state;
  useEffect(() => {
    if (loadedState !== state) reload();
  }, [loadedState, state, reload]);
  if (loadedState !== state) return <LookupFallback status={reloadFailed ? "failed" : "loading"} />;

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
          presentation={presentation}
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
            joinCode={presentation.joinCode}
            onDisplayOpen={onDisplayOpen}
          />
        </>
      );
  }
}
