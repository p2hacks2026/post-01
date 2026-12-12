import type { ScreenPresentation } from "@shared/presentation";
import { useEffect, useState } from "react";
import { useSlideKeySender } from "../../features/display-window/slide-keys";
import { joinUrl } from "../../features/presentation-links/join-url";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { usePresentationConnection } from "../../features/sync/usePresentationConnection";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import { expireExclamations, type ProjectionState, updateProjection } from "./projection-state";
import { ProjectionScreen } from "./ProjectionScreen";
import { useScreenPresentation } from "./useScreenPresentation";

export function ProjectionScreenContainer({ joinCode }: { joinCode: string }) {
  const lookup = useScreenPresentation(joinCode);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  return (
    <ConnectedProjection
      joinCode={joinCode}
      presentation={lookup.presentation}
      reloadPresentation={lookup.reload}
    />
  );
}

function ConnectedProjection({
  joinCode,
  presentation,
  reloadPresentation,
}: {
  joinCode: string;
  presentation: ScreenPresentation;
  reloadPresentation: () => void;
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
      // 再接続中に届いた「！」は取り直さない。状態とページは snapshot で追いつく。
      // snapshot では PDF を入れ直したことが分からないので、発表は引き直す
      onOpen: (isReconnect) => {
        if (isReconnect) reloadPresentation();
      },
      onMessage: (message) => {
        if (message.type === "slides_changed") reloadPresentation();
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

  const sendSlideKey = useSlideKeySender(joinCode);

  const { state, currentSlide, exclamations } = projection;
  const imageUrl =
    currentSlide === null ? undefined : presentation.slides[currentSlide - 1]?.imageUrl;
  return (
    <>
      {state === "preparing" ? (
        <ProjectionScreen
          state="preparing"
          joinUrl={joinUrl(joinCode)}
          joinCode={joinCode}
          onSlideKey={sendSlideKey}
        />
      ) : state === "ended" ? (
        <ProjectionScreen state="ended" onSlideKey={sendSlideKey} />
      ) : (
        imageUrl && (
          <ProjectionScreen
            state="presenting"
            imageUrl={imageUrl}
            exclamations={exclamations}
            onSlideKey={sendSlideKey}
          />
        )
      )}
      <ConnectionLostNotice status={status} />
    </>
  );
}
