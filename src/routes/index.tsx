import { createFileRoute } from "@tanstack/react-router";
import { HelloScreen } from "../screens/hello/HelloScreen";

export const Route = createFileRoute("/")({ component: HelloScreen });
