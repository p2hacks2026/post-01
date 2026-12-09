import { ProjectionScreenContainer } from "../projection/ProjectionScreenContainer";
import { useScreenPresentation } from "../projection/useScreenPresentation";
import { LookupFallback } from "./LookupFallback";

// 表示用 URL はどの状態でも発表画面に映る画面を出し、状態ごとの表示はその画面が切り替えるので、
// ここでは WebSocket につながない
export function ScreenSwitch({ joinCode }: { joinCode: string }) {
  const lookup = useScreenPresentation(joinCode);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  return <ProjectionScreenContainer joinCode={joinCode} />;
}
