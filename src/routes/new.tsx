import { createFileRoute } from "@tanstack/react-router";
import { PresentationSetupScreenContainer } from "../screens/presentation-setup/PresentationSetupScreenContainer";

export const Route = createFileRoute("/new")({ component: NewPresentationRoute });

function NewPresentationRoute() {
  const navigate = Route.useNavigate();
  return (
    <PresentationSetupScreenContainer
      view="before-import"
      onCreated={(presenterToken) =>
        navigate({ to: "/presenter/$presenterToken", params: { presenterToken } })
      }
      onRestore={(presenterToken) =>
        void navigate({ to: "/presenter/$presenterToken", params: { presenterToken } })
      }
    />
  );
}
