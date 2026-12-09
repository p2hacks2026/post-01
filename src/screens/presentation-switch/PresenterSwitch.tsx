import type { PresenterPresentation } from "@shared/presentation";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { PresentationSetupScreenContainer } from "../presentation-setup/PresentationSetupScreenContainer";
import { PresenterToolScreenContainer } from "../presenter-tool/PresenterToolScreenContainer";
import { LookupFallback } from "./LookupFallback";
import { Placeholder } from "./Placeholder";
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
  // 発表者ツール画面は自分で WebSocket につないで切れたことを出すので、それ以外の画面のときだけここで出す
  switch (presenterScreenFor(state)) {
    case "presentation-setup":
      return (
        <>
          <ConnectionLostNotice status={status} />
          <PresentationSetupScreenContainer
            presenterToken={presenterToken}
            slides={presentation.slides}
          />
        </>
      );
    case "presenter-tool":
      return <PresenterToolScreenContainer presenterToken={presenterToken} />;
    case "review":
      return (
        <>
          <ConnectionLostNotice status={status} />
          {/* TODO: #103 で ReviewScreenContainer に差し替える */}
          <Placeholder name="振り返り画面" />
        </>
      );
  }
}
