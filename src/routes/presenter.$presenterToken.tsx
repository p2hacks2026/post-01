import { createFileRoute } from "@tanstack/react-router";
import { PresenterSwitch } from "../screens/presentation-switch/PresenterSwitch";

export const Route = createFileRoute("/presenter/$presenterToken")({ component: PresenterRoute });

function PresenterRoute() {
  const { presenterToken } = Route.useParams();
  // 別の発表の URL へ移ったときに、前の発表の状態と接続を持ち越さない
  return <PresenterSwitch key={presenterToken} presenterToken={presenterToken} />;
}
