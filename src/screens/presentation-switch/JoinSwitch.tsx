import { useEffect } from "react";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { useSharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { CommentScreenContainer } from "../comment/CommentScreenContainer";
import { visibleSlideCount } from "../comment/slide-follow";
import { ReviewScreenContainer } from "../review/ReviewScreenContainer";
import { StartScreenContainer } from "../start/StartScreenContainer";
import { RouteLookupFallback } from "./LookupFallback";
import { ScreenSizeGuard } from "./ScreenSizeGuard";
import { joinScreenFor } from "./screen-for-state";
import { reloadOnOpenAndSlidesChanged } from "./slides-reload";
import { useAudiencePresentation } from "./useAudiencePresentation";
import { useReceivedProgress } from "./useReceivedProgress";

export function JoinSwitch({ joinCode }: { joinCode: string }) {
  const lookup = useAudiencePresentation(joinCode);
  if (lookup.status === "not_found" || lookup.status === "failed") {
    return <RouteLookupFallback status={lookup.status} />;
  }
  return <Connected joinCode={joinCode} lookup={lookup} />;
}

function Connected({
  joinCode,
  lookup,
}: {
  joinCode: string;
  lookup: ReturnType<typeof useAudiencePresentation>;
}) {
  const connection = useSharedPresentationConnection({ kind: "join", joinCode });
  const received = useReceivedProgress(connection);
  const { listen, status } = connection;
  const { reload, observeSlide, maxShownSlide } = lookup;
  useEffect(
    () => listen(reloadOnOpenAndSlidesChanged(reload, observeSlide)),
    [listen, reload, observeSlide],
  );

  if (lookup.status !== "found") return <RouteLookupFallback status={lookup.status} />;
  const { presentation } = lookup;
  const { state, currentSlide, startedAt } = received ?? presentation;
  const screen = joinScreenFor(state);
  switch (screen.screen) {
    case "start":
      return (
        <>
          {screen.state === "preparing" && <ConnectionLostNotice status={status} />}
          {/* 準備中から発表中に変わっても同じ位置に描くので、参加の記録を持ったまま表示が切り替わる */}
          <StartScreenContainer
            joinCode={joinCode}
            state={screen.state}
            started={startedAt !== null}
            renderComment={(username) => (
              <CommentScreenContainer
                joinCode={joinCode}
                username={username}
                presentation={presentation}
                currentSlide={currentSlide}
                visibleSlideCount={visibleSlideCount(
                  maxShownSlide,
                  currentSlide,
                  presentation.slides.length,
                )}
                connection={connection}
              />
            )}
          />
        </>
      );
    case "review":
      return (
        <ScreenSizeGuard screen="audience-review">
          <ConnectionLostNotice status={status} />
          {/* 発表中のコメント画面とは描く位置が違うので、終了すると入力の枠ごと外れ、振り返り画面を新しく出す */}
          <ReviewScreenContainer view="audience" joinCode={joinCode} />
        </ScreenSizeGuard>
      );
  }
}
