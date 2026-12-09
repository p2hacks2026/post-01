import { PresentationNotFoundScreen } from "../presentation-not-found/PresentationNotFoundScreen";

export function LookupFallback({ status }: { status: "loading" | "not_found" | "failed" }) {
  switch (status) {
    case "loading":
      return null;
    case "not_found":
      return <PresentationNotFoundScreen />;
    case "failed":
      return (
        <main className="flex min-h-dvh items-center justify-center bg-light-bg p-4 text-light-text">
          <p>読み込みに失敗しました。ページを再読み込みしてください</p>
        </main>
      );
  }
}
