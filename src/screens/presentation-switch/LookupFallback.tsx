import { PresentationNotFoundScreen } from "../presentation-not-found/PresentationNotFoundScreen";
import { ScreenSizeGuard } from "./ScreenSizeGuard";

type LookupStatus = "loading" | "not_found" | "failed";

// 発表の状態がまだ分からず、どの画面を出すか決められないときの表示。
export function RouteLookupFallback({ status }: { status: LookupStatus }) {
  return (
    <ScreenSizeGuard screen="fallback">
      <LookupFallback status={status} />
    </ScreenSizeGuard>
  );
}

export function LookupFallback({ status }: { status: LookupStatus }) {
  switch (status) {
    case "loading":
      return null;
    case "not_found":
      return <PresentationNotFoundScreen />;
    case "failed":
      return (
        <main className="flex min-h-dvh items-center justify-center bg-dark-bg p-4 text-dark-text">
          <p>読み込みに失敗しました。ページを再読み込みしてください</p>
        </main>
      );
  }
}
