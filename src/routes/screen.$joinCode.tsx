import { createFileRoute } from "@tanstack/react-router";
import { ScreenSwitch } from "../screens/presentation-switch/ScreenSwitch";
import { ScreenSizeGuard } from "../screens/presentation-switch/ScreenSizeGuard";

export const Route = createFileRoute("/screen/$joinCode")({ component: ScreenRoute });

function ScreenRoute() {
  const { joinCode } = Route.useParams();
  // 別の発表の URL へ移ったときに、前の発表の状態を持ち越さない
  return (
    <ScreenSizeGuard screen="projection">
      <ScreenSwitch key={joinCode} joinCode={joinCode} />
    </ScreenSizeGuard>
  );
}
