import { Outlet, createRootRoute } from "@tanstack/react-router";
import { NoticeProvider } from "../components/Notice";

export const Route = createRootRoute({
  component: () => (
    <NoticeProvider>
      <Outlet />
    </NoticeProvider>
  ),
});
