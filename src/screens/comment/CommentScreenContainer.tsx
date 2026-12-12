import type { AudienceExclamationList, Exclamation, NewExclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { AudiencePresentation } from "@shared/presentation";
import { useEffect, useState } from "react";
import { client } from "../../api";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import type { SharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { NO_REACTIONS, setMyReaction, type CommentReactions } from "./comment-reactions";
import { CommentScreen } from "./CommentScreen";
import { followExclamations } from "./follow-exclamations";
import {
  createSlideFollowState,
  maxShownSlideAfterMessage,
  onPresenterSlideChanged,
  returnToLatest,
  selectViewingSlide,
  syncSlideRange,
} from "./slide-follow";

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
  connection: { listen, status },
}: {
  joinCode: string;
  username: string;
  presentation: AudiencePresentation;
  currentSlide: number | null;
  connection: SharedPresentationConnection;
}) {
  const totalSlides = presentation.slides.length;
  const [hasDraftText, setHasDraftText] = useState(false);
  const [exclamations, setExclamations] = useState<readonly Exclamation[]>([]);
  const [reactions, setReactions] = useState<CommentReactions>(NO_REACTIONS);
  const [wsMaxShownSlide, setWsMaxShownSlide] = useState(presentation.maxShownSlide);
  const [slideFollow, setSlideFollow] = useState(() =>
    createSlideFollowState({
      presenterSlide: currentSlide,
      maxShownSlide: presentation.maxShownSlide,
      totalSlides,
    }),
  );
  const [syncedInputs, setSyncedInputs] = useState({
    currentSlide,
    maxShownSlide: Math.max(presentation.maxShownSlide, wsMaxShownSlide),
    totalSlides,
  });

  useEffect(
    () =>
      followExclamations(listen, () => loadExclamations(joinCode), setExclamations, setReactions),
    [listen, joinCode],
  );

  // WebSocket の current_slide_changed 等で発表者が出した最大スライド番号を追跡する（ADR 047）
  useEffect(
    () =>
      listen({
        onOpen: () => {},
        onMessage: (message) => {
          setWsMaxShownSlide((previous) => maxShownSlideAfterMessage(previous, message));
        },
      }),
    [listen],
  );

  const effectiveMaxShownSlide = Math.max(presentation.maxShownSlide, wsMaxShownSlide);
  if (
    syncedInputs.currentSlide !== currentSlide ||
    syncedInputs.maxShownSlide !== effectiveMaxShownSlide ||
    syncedInputs.totalSlides !== totalSlides
  ) {
    setSyncedInputs({
      currentSlide,
      maxShownSlide: effectiveMaxShownSlide,
      totalSlides,
    });
    setSlideFollow((previous) => {
      const ranged = syncSlideRange(previous, effectiveMaxShownSlide, totalSlides);
      return syncedInputs.currentSlide !== currentSlide
        ? onPresenterSlideChanged(ranged, currentSlide, totalSlides, { hasDraftText })
        : ranged;
    });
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

  const visibleSlides = presentation.slides
    .slice(0, slideFollow.maxShownSlide)
    .map((slide, index) => ({
      slideNumber: index + 1,
      imageUrl: slide.imageUrl,
    }));
  const viewingSlide = slideFollow.viewingSlide;
  const imageUrl =
    viewingSlide === null ? undefined : presentation.slides[viewingSlide - 1]?.imageUrl;

  return (
    <>
      {viewingSlide !== null && imageUrl !== undefined && (
        <CommentScreen
          slideNumber={viewingSlide}
          slideImageUrl={imageUrl}
          slides={visibleSlides}
          presenterSlide={slideFollow.presenterSlide}
          hasSlideUpdate={slideFollow.hasUpdate}
          exclamations={exclamations}
          reactions={reactions}
          onReact={(exclamationId, kind, on) => void react(exclamationId, kind, on)}
          onSubmit={submit}
          onInputOpenChange={setHasDraftText}
          onViewingSlideChange={(nextSlide) =>
            setSlideFollow((previous) => selectViewingSlide(previous, nextSlide, totalSlides))
          }
          onReturnToLatest={() => setSlideFollow((previous) => returnToLatest(previous))}
        />
      )}
      <ConnectionLostNotice status={status} />
    </>
  );
}
