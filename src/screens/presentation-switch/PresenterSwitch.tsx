import type { PresenterPresentation } from "@shared/presentation";
import { useEffect, useState } from "react";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { useSharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { clearHandover, handoverFor } from "../presentation-setup/handover";
import { PresentationSetupScreenContainer } from "../presentation-setup/PresentationSetupScreenContainer";
import { PresenterToolScreenContainer } from "../presenter-tool/PresenterToolScreenContainer";
import { ReviewScreenContainer } from "../review/ReviewScreenContainer";
import { RouteLookupFallback } from "./LookupFallback";
import { ScreenSizeGuard } from "./ScreenSizeGuard";
import { presenterSwitchView, sameProgressStamp } from "./presenter-switch-view";
import { presenterScreenFor } from "./screen-for-state";
import { usePresenterPresentation } from "./usePresenterPresentation";
import { useReceivedProgress } from "./useReceivedProgress";

export function PresenterSwitch({ presenterToken }: { presenterToken: string }) {
  const lookup = usePresenterPresentation(
    presenterToken,
    handoverFor(presenterToken)?.presentation,
  );
  useEffect(clearHandover, [presenterToken]);
  if (lookup.status !== "found") return <RouteLookupFallback status={lookup.status} />;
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
  const received = useReceivedProgress(connection) ?? presentation;
  const { state, startedAt } = received;
  const { status } = connection;
  // 開始か発表に戻るときに発表画面を開けなかったことを、発表者ツール画面に替わったあとに出すので、ここで持つ
  const [displayOpenFailed, setDisplayOpenFailed] = useState(false);
  const onDisplayOpen = (opened: boolean) => setDisplayOpenFailed(!opened);

  // 台本と「！」の有無は別の状態の間に変わるので、引いた発表が届いた状態と開始の時刻のものになるまで引き直す
  const { state: loadedState, startedAt: loadedStartedAt } = presentation;
  useEffect(() => {
    const loaded = { state: loadedState, startedAt: loadedStartedAt };
    if (!sameProgressStamp(loaded, { state, startedAt })) reload();
  }, [loadedState, loadedStartedAt, state, startedAt, reload]);
  const view = presenterSwitchView(presentation, received, reloadFailed);
  if (view !== "screen") return <RouteLookupFallback status={view} />;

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
        <ScreenSizeGuard screen="presenter-tool">
          <PresenterToolScreenContainer
            presenterToken={presenterToken}
            presentation={presentation}
            displayOpenFailed={displayOpenFailed}
            onDisplayOpen={onDisplayOpen}
          />
        </ScreenSizeGuard>
      );
    case "review":
      return (
        <ScreenSizeGuard screen="presenter-review">
          <ConnectionLostNotice status={status} />
          <ReviewScreenContainer
            view="presenter"
            presenterToken={presenterToken}
            presentation={presentation}
            onDisplayOpen={onDisplayOpen}
          />
        </ScreenSizeGuard>
      );
  }
}
