import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PresentationSetupScreenContainer } from "../screens/presentation-setup/PresentationSetupScreenContainer";

export const Route = createFileRoute("/")({ component: TopPage });

function TopPage() {
  const navigate = useNavigate();
  return (
    <PresentationSetupScreenContainer
      onCreated={(presenterToken) =>
        navigate({ to: "/presenter/$presenterToken", params: { presenterToken } })
      }
    />
  );
}
