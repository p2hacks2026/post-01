import type { AudienceExclamationList, Exclamation, NewExclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { AudiencePresentation } from "@shared/presentation";
import { useEffect, useState } from "react";
import { client } from "../../api";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import type { SharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { NO_REACTIONS, setMyReaction, type CommentReactions } from "./comment-reactions";
import { hasSeenCommentOnboarding, markCommentOnboardingSeen } from "./comment-onboarding";
import { CommentScreen } from "./CommentScreen";
import { followExclamations } from "./follow-exclamations";
import {
  createSlideFollowState,
  clampSlideNumber,
  onPresenterSlideChanged,
  returnToLatest,
  selectViewingSlide,
} from "./slide-follow";
import type { ArrivedExclamation } from "./useExclamationBubbles";

const join = client.api.join[":joinCode"];

async function loadExclamations(joinCode: string): Promise<AudienceExclamationList | null> {
  const res = await join.exclamations.$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET exclamations failed: ${res.status}`);
  return res.json();
}

export function CommentScreenContainer({
  joinCode,
  username,
  presentation,
  currentSlide,
  visibleSlideCount,
  connection: { listen, status },
}: {
  joinCode: string;
  username: string;
  presentation: AudiencePresentation;
  currentSlide: number | null;
  visibleSlideCount: number;
  connection: SharedPresentationConnection;
}) {
  const presenterSlide =
    currentSlide === null || visibleSlideCount === 0
      ? null
      : clampSlideNumber(currentSlide, visibleSlideCount);
  const [hasDraftText, setHasDraftText] = useState(false);
  const [exclamations, setExclamations] = useState<readonly Exclamation[]>([]);
  const [arrivedExclamations, setArrivedExclamations] = useState<readonly ArrivedExclamation[]>([]);
  const [reactions, setReactions] = useState<CommentReactions>(NO_REACTIONS);
  const [onboardingOpen, setOnboardingOpen] = useState(() => !hasSeenCommentOnboarding());
  const [slideFollow, setSlideFollow] = useState(() => createSlideFollowState(presenterSlide));
  const { viewingSlide } = slideFollow;

  useEffect(
    () =>
      followExclamations(
        listen,
        () => loadExclamations(joinCode),
        setExclamations,
        setReactions,
        (exclamation) =>
          setArrivedExclamations((current) => [
            ...current,
            { exclamation, arrivedAt: performance.now() },
          ]),
      ),
    [listen, joinCode],
  );

  if (
    slideFollow.presenterSlide !== presenterSlide ||
    (viewingSlide !== null && viewingSlide > visibleSlideCount)
  ) {
    setSlideFollow(
      onPresenterSlideChanged(slideFollow, presenterSlide, visibleSlideCount, hasDraftText),
    );
  }

  // 返事を待たずに件数と枠を変え、2xx 以外なら逆の操作で戻す。件数はあとから届くメッセージで置き換わる
  async function react(exclamationId: string, kind: ExclamationKindId, on: boolean) {
    setReactions((current) => setMyReaction(current, exclamationId, kind, on));
    const param = { joinCode, exclamationId, kind };
    let accepted = false;
    try {
      const res = await (on
        ? join.exclamations[":exclamationId"].reactions[":kind"].$put({ param })
        : join.exclamations[":exclamationId"].reactions[":kind"].$delete({ param }));
      accepted = res.ok;
    } catch {}
    if (!accepted) setReactions((current) => setMyReaction(current, exclamationId, kind, !on));
  }

  // 送った「！」は、送った本人にも WebSocket で届いたときに一覧へ足す（ADR 047）
  async function submit(exclamation: Omit<NewExclamation, "username">) {
    const res = await join.exclamations.$post({
      param: { joinCode },
      json: username === "" ? exclamation : { ...exclamation, username },
    });
    if (res.status !== 201) throw new Error(`POST exclamations failed: ${res.status}`);
  }

  const visibleSlides = presentation.slides.slice(0, visibleSlideCount).map((slide, index) => ({
    slideNumber: index + 1,
    imageUrl: slide.imageUrl,
  }));
  return (
    <>
      {viewingSlide !== null && (
        <CommentScreen
          slideNumber={viewingSlide}
          slides={visibleSlides}
          presenterSlide={slideFollow.presenterSlide}
          hasSlideUpdate={slideFollow.hasUpdate}
          exclamations={exclamations}
          arrivedExclamations={arrivedExclamations}
          reactions={reactions}
          onReact={(exclamationId, kind, on) => void react(exclamationId, kind, on)}
          onSubmit={submit}
          onInputOpenChange={setHasDraftText}
          onViewingSlideChange={(nextSlide) =>
            setSlideFollow((previous) => selectViewingSlide(previous, nextSlide))
          }
          onReturnToLatest={() => setSlideFollow(returnToLatest)}
          onboardingOpen={onboardingOpen}
          onOnboardingClose={() => {
            markCommentOnboardingSeen();
            setOnboardingOpen(false);
          }}
        />
      )}
      <ConnectionLostNotice status={status} />
    </>
  );
}
