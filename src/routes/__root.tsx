import { DefaultGlobalNotFound, Outlet, createRootRoute } from "@tanstack/react-router";
import { NoticeProvider } from "../components/Notice";
import { ScreenSizeGuard } from "../screens/presentation-switch/ScreenSizeGuard";

export const Route = createRootRoute({
  notFoundComponent: () => (
    <ScreenSizeGuard screen="fallback">
      <DefaultGlobalNotFound />
    </ScreenSizeGuard>
  ),
  component: () => (
    <NoticeProvider>
      <Outlet />
    </NoticeProvider>
  ),
});
