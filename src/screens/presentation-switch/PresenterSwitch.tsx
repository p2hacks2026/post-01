import type { PresenterPresentation } from "@shared/presentation";
import { client } from "../../api";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { PresentationSetupScreenContainer } from "../presentation-setup/PresentationSetupScreenContainer";
import { ReviewScreenContainer } from "../review/ReviewScreenContainer";
import { LookupFallback } from "./LookupFallback";
import { Placeholder } from "./Placeholder";
import { presenterScreenFor } from "./screen-for-state";
import { usePresentationLookup } from "./usePresentationLookup";
import { usePresentationState } from "./usePresentationState";

async function loadPresentation(presenterToken: string): Promise<PresenterPresentation | null> {
  const res = await client.api.presenter[":presenterToken"].$get({ param: { presenterToken } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET presenter failed: ${res.status}`);
  return res.json();
}

export function PresenterSwitch({ presenterToken }: { presenterToken: string }) {
  const lookup = usePresentationLookup(presenterToken, loadPresentation);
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
      // TODO: #63 で PresenterToolScreenContainer に差し替える
      // TODO: #60 の WordCloud を、#57 の PresenterToolScreen の「みんなの注目！」の場所に置く。
      // #63 の PresenterToolScreenContainer で、届いたすべての「！」を countWords に渡す
      return <Placeholder name="発表者ツール画面" />;
    case "review":
      return (
        <>
          <ConnectionLostNotice status={status} />
          <ReviewScreenContainer presenterToken={presenterToken} />
        </>
      );
  }
}
