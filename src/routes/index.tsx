import { createFileRoute } from "@tanstack/react-router";
import { EntryScreenContainer } from "../screens/entry/EntryScreenContainer";
import { ScreenSizeGuard } from "../screens/presentation-switch/ScreenSizeGuard";

export const Route = createFileRoute("/")({ component: TopRoute });

function TopRoute() {
  const navigate = Route.useNavigate();
  return (
    <ScreenSizeGuard screen="entry">
      <EntryScreenContainer
        onJoin={(joinCode) => void navigate({ to: "/join/$joinCode", params: { joinCode } })}
        onPresent={() => void navigate({ to: "/new" })}
      />
    </ScreenSizeGuard>
  );
}
