import { createFileRoute } from "@tanstack/react-router";
import { HelloScreenContainer } from "../screens/hello/HelloScreenContainer";

export const Route = createFileRoute("/")({ component: HelloScreenContainer });
