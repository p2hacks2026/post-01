import type { AudiencePresentation } from "@shared/presentation";
import { client } from "../../api";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { StartScreenContainer } from "../start/StartScreenContainer";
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
  const { state, status } = usePresentationState({ kind: "join", joinCode }, presentation.state);
  const screen = joinScreenFor(state);
  switch (screen.screen) {
    case "start":
      return (
        <>
          {/* 発表中に参加したあとのコメント画面は、自分で WebSocket につないで切れたことを出す */}
          {screen.state === "preparing" && <ConnectionLostNotice status={status} />}
          {/* 準備中から発表中に変わっても同じ位置に描くので、参加の記録を持ったまま表示が切り替わる */}
          <StartScreenContainer joinCode={joinCode} state={screen.state} />
        </>
      );
    case "read-only-comment":
      return (
        <>
          <ConnectionLostNotice status={status} />
          {/* TODO: #110 で閲覧専用のコメント画面に差し替える */}
          <Placeholder name="閲覧専用のコメント画面" />
        </>
      );
  }
}
