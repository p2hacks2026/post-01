import { createFileRoute } from "@tanstack/react-router";
import { EntryScreenContainer } from "../screens/entry/EntryScreenContainer";

export const Route = createFileRoute("/")({ component: TopRoute });

function TopRoute() {
  const navigate = Route.useNavigate();
  return (
    <EntryScreenContainer
      onJoin={(joinCode) => void navigate({ to: "/join/$joinCode", params: { joinCode } })}
      onPresent={() => void navigate({ to: "/new" })}
    />
  );
}
