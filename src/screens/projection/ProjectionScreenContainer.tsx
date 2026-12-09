import type { ScreenPresentation } from "@shared/presentation";
import { useEffect, useState } from "react";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { usePresentationConnection } from "../../features/sync/usePresentationConnection";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import { expireExclamations, type ProjectionState, updateProjection } from "./projection-state";
import { ProjectionScreen } from "./ProjectionScreen";
import { useScreenPresentation } from "./useScreenPresentation";

export function ProjectionScreenContainer({ joinCode }: { joinCode: string }) {
  const lookup = useScreenPresentation(joinCode);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  return <ConnectedProjection joinCode={joinCode} presentation={lookup.presentation} />;
}

function ConnectedProjection({
  joinCode,
  presentation,
}: {
  joinCode: string;
  presentation: ScreenPresentation;
}) {
  const [projection, setProjection] = useState<ProjectionState>({
    state: presentation.state,
    currentSlide: presentation.currentSlide,
    exclamations: [],
    recentStarts: [],
  });
  const status = usePresentationConnection(
    { kind: "screen", joinCode },
    {
      onOpen: () => {}, // 再接続中に届いた「！」は取り直さない。状態とページは snapshot で追いつく。
      // TODO: #52・#53・#55 の配信が揃ったら #140 の Preview で開始から終了まで確かめる。
      onMessage: (message) => {
        const receivedAt = performance.now();
        setProjection((previous) => updateProjection(previous, message, receivedAt));
      },
    },
  );

  // 受信順に並ぶため、先頭の「！」の期限にだけタイマーを置けばよい。
  const nextExpiry = projection.exclamations[0]?.expiresAt;
  useEffect(() => {
    if (nextExpiry === undefined) return;
    const timer = window.setTimeout(() => {
      const now = Math.max(nextExpiry, performance.now());
      setProjection((previous) => expireExclamations(previous, now));
    }, nextExpiry - performance.now());
    return () => window.clearTimeout(timer);
  }, [nextExpiry]);

  const { state, currentSlide, exclamations } = projection;
  const imageUrl =
    currentSlide === null ? undefined : presentation.slides[currentSlide - 1]?.imageUrl;
  return (
    <>
      {state === "preparing" ? (
        <ProjectionScreen state="preparing" joinOrigin={location.origin} joinCode={joinCode} />
      ) : (
        imageUrl && (
          <ProjectionScreen state={state} imageUrl={imageUrl} exclamations={exclamations} />
        )
      )}
      <ConnectionLostNotice status={status} />
    </>
  );
}
