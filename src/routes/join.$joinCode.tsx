import { createFileRoute } from "@tanstack/react-router";
import {
  StartScreenContainer,
  type PresentationState,
} from "../screens/start/StartScreenContainer";

// 発表の状態のモック。URL から発表を引く API（#49）と状態の変化を受け取る機能（#67）の代わりに、
// ?state= で状態を決める
const MOCK_STATES: readonly PresentationState[] = ["preparing", "presenting", "ended"];

export const Route = createFileRoute("/join/$joinCode")({
  validateSearch: (search): { state: PresentationState } => ({
    state: MOCK_STATES.find((state) => state === search.state) ?? "preparing",
  }),
  component: JoinRoute,
});

function JoinRoute() {
  const { joinCode } = Route.useParams();
  const { state } = Route.useSearch();
  return <StartScreenContainer joinLink={joinCode} state={state} />;
}
