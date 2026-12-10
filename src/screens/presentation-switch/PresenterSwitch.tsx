import type { PresenterPresentation } from "@shared/presentation";
import { useState } from "react";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { PresentationSetupScreenContainer } from "../presentation-setup/PresentationSetupScreenContainer";
import { PresenterToolScreenContainer } from "../presenter-tool/PresenterToolScreenContainer";
import { ReviewScreenContainer } from "../review/ReviewScreenContainer";
import { LookupFallback } from "./LookupFallback";
import { presenterScreenFor } from "./screen-for-state";
import { usePresentationState } from "./usePresentationState";
import { usePresenterPresentation } from "./usePresenterPresentation";

export function PresenterSwitch({ presenterToken }: { presenterToken: string }) {
  const lookup = usePresenterPresentation(presenterToken);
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
  const { state, status } = usePresentationState(
    { kind: "presenter", presenterToken },
    presentation.state,
  );
  // 開始の確認で発表画面を開けなかったことを、発表者ツール画面に替わったあとに出すので、ここで持つ
  const [displayOpenFailed, setDisplayOpenFailed] = useState(false);
  const onDisplayOpen = (opened: boolean) => setDisplayOpenFailed(!opened);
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
          <ReviewScreenContainer presenterToken={presenterToken} />
        </>
      );
  }
}
