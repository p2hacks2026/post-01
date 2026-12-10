import { useEffect } from "react";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { useSharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { CommentScreenContainer } from "../comment/CommentScreenContainer";
import { StartScreenContainer } from "../start/StartScreenContainer";
import { LookupFallback } from "./LookupFallback";
import { joinScreenFor } from "./screen-for-state";
import { useAudiencePresentation } from "./useAudiencePresentation";
import { useReceivedProgress } from "./useReceivedProgress";

export function JoinSwitch({ joinCode }: { joinCode: string }) {
  const lookup = useAudiencePresentation(joinCode);
  // 見つからない発表につなぎ直し続けないよう、接続ごと外す
  if (lookup.status === "not_found" || lookup.status === "failed") {
    return <LookupFallback status={lookup.status} />;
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
  const { reload } = lookup;

  // snapshot では PDF を入れ直したことが分からないので、つなぎ直したら発表を引き直す
  useEffect(
    () =>
      listen({
        onOpen: (isReconnect) => {
          if (isReconnect) reload();
        },
        onMessage: (message) => {
          if (message.type === "slides_changed") reload();
        },
      }),
    [listen, reload],
  );

  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  const { presentation } = lookup;
  const { state, currentSlide } = received ?? presentation;
  const screen = joinScreenFor(state);
  switch (screen.screen) {
    case "start":
      return (
        <>
          {/* 発表中に参加したあとのコメント画面は、切れたことを自分で出す */}
          {screen.state === "preparing" && <ConnectionLostNotice status={status} />}
          {/* 準備中から発表中に変わっても同じ位置に描くので、参加の記録を持ったまま表示が切り替わる */}
          <StartScreenContainer
            joinCode={joinCode}
            state={screen.state}
            renderComment={(username) => (
              <CommentScreenContainer
                view="presenting"
                joinCode={joinCode}
                username={username}
                presentation={presentation}
                currentSlide={currentSlide}
                connection={connection}
              />
            )}
          />
        </>
      );
    case "read-only-comment":
      return (
        <>
          <ConnectionLostNotice status={status} />
          {/* 発表中のコメント画面とは描く位置が違うので、終了すると入力の枠ごと外れ、閲覧専用の画面を新しく出す */}
          <CommentScreenContainer view="read-only" joinCode={joinCode} />
        </>
      );
  }
}
