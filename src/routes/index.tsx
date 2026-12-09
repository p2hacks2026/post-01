import { createFileRoute } from "@tanstack/react-router";
import { Placeholder } from "../screens/presentation-switch/Placeholder";

// TODO: #81 で PresentationSetupScreenContainer に差し替える
export const Route = createFileRoute("/")({
  component: () => <Placeholder name="発表準備画面" />,
});
