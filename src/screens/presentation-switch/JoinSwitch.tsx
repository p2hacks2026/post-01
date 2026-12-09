import type { AudiencePresentation } from "@shared/presentation";
import { client } from "../../api";
import { LookupFallback } from "./LookupFallback";
import { Placeholder } from "./Placeholder";
import { joinScreenFor } from "./screen-for-state";
import { usePresentationLookup } from "./usePresentationLookup";
import { usePresentationState } from "./usePresentationState";

async function loadPresentation(joinCode: string): Promise<AudiencePresentation | null> {
  const res = await client.api.join[":joinCode"].$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET join failed: ${res.status}`);
  return res.json();
}

export function JoinSwitch({ joinCode }: { joinCode: string }) {
  const lookup = usePresentationLookup(joinCode, loadPresentation);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  return <ByState joinCode={joinCode} presentation={lookup.presentation} />;
}

function ByState({
  joinCode,
  presentation,
}: {
  joinCode: string;
  presentation: AudiencePresentation;
}) {
  const state = usePresentationState({ kind: "join", joinCode }, presentation.state);
  switch (joinScreenFor(state)) {
    case "start":
      // TODO: #131 で StartScreenContainer に差し替える
      return <Placeholder name="スタート画面" />;
    case "read-only-comment":
      // TODO: #110 で閲覧専用のコメント画面に差し替える
      return <Placeholder name="閲覧専用のコメント画面" />;
  }
}
