import type { ScreenPresentation } from "@shared/presentation";
import { client } from "../../api";
import { LookupFallback } from "./LookupFallback";
import { Placeholder } from "./Placeholder";
import { usePresentationLookup } from "./usePresentationLookup";

async function loadPresentation(joinCode: string): Promise<ScreenPresentation | null> {
  const res = await client.api.screen[":joinCode"].$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET screen failed: ${res.status}`);
  return res.json();
}

// 表示用 URL はどの状態でも発表画面に映る画面を出し、状態ごとの表示はその画面が切り替えるので、
// ここでは WebSocket につながない
export function ScreenSwitch({ joinCode }: { joinCode: string }) {
  const lookup = usePresentationLookup(joinCode, loadPresentation);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  // TODO: #113 で発表画面に映る画面のコンテナーに差し替える
  return <Placeholder name="発表画面に映る画面" />;
}
