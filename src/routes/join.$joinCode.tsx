import { createFileRoute } from "@tanstack/react-router";
import { JoinSwitch } from "../screens/presentation-switch/JoinSwitch";

export const Route = createFileRoute("/join/$joinCode")({ component: JoinRoute });

function JoinRoute() {
  const { joinCode } = Route.useParams();
  // 別の発表の URL へ移ったときに、前の発表の状態と接続を持ち越さない
  return <JoinSwitch key={joinCode} joinCode={joinCode} />;
}
