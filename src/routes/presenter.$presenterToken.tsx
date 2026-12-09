import { createFileRoute, useRouter } from "@tanstack/react-router";
import { getPresenterPresentation } from "../screens/presentation-setup/presenterApi";
import { PresentationSetupScreenContainer } from "../screens/presentation-setup/PresentationSetupScreenContainer";

// 発表準備画面を確かめるための最小限のルート。見つからないときと準備中でないときは、文言だけを出す
export const Route = createFileRoute("/presenter/$presenterToken")({
  loader: ({ params }) => getPresenterPresentation(params.presenterToken),
  component: PresenterPage,
});

function PresenterPage() {
  const { presenterToken } = Route.useParams();
  const presentation = Route.useLoaderData();
  const router = useRouter();
  if (!presentation) return <p>発表が見つかりません</p>;
  if (presentation.state !== "preparing") return <p>発表を開始しました</p>;
  return (
    <PresentationSetupScreenContainer
      presenterToken={presenterToken}
      presentation={presentation}
      onStarted={() => router.invalidate()}
    />
  );
}
