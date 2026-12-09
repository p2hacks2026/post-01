import { createFileRoute } from "@tanstack/react-router";
import { ScreenSwitch } from "../screens/presentation-switch/ScreenSwitch";

export const Route = createFileRoute("/screen/$joinCode")({ component: ScreenRoute });

function ScreenRoute() {
  const { joinCode } = Route.useParams();
  // 別の発表の URL へ移ったときに、前の発表の状態を持ち越さない
  return <ScreenSwitch key={joinCode} joinCode={joinCode} />;
}
