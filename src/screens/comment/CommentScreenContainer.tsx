import type { Exclamation, ExclamationList, NewExclamation } from "@shared/exclamation";
import type { AudiencePresentation } from "@shared/presentation";
import { useEffect, useState } from "react";
import { client } from "../../api";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import type { SharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import { useAudiencePresentation } from "../presentation-switch/useAudiencePresentation";
import { usePresentationLookup } from "../presentation-switch/usePresentationLookup";
import { exclamationsOnSlide, slideToShow } from "./comment-state";
import { CommentScreen } from "./CommentScreen";
import { followExclamations } from "./follow-exclamations";

const join = client.api.join[":joinCode"];

async function loadExclamations(joinCode: string): Promise<ExclamationList | null> {
  const res = await join.exclamations.$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET exclamations failed: ${res.status}`);
  return res.json();
}

type CommentScreenContainerProps =
  | {
      view: "presenting";
      joinCode: string;
      username: string;
      presentation: AudiencePresentation;
      currentSlide: number | null;
      connection: SharedPresentationConnection;
    }
  | { view: "read-only"; joinCode: string };

export function CommentScreenContainer(props: CommentScreenContainerProps) {
  return props.view === "presenting" ? (
    <ConnectedComment {...props} />
  ) : (
    <LoadedReadOnlyComment joinCode={props.joinCode} />
  );
}

function ConnectedComment({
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
  const [heldSlide, setHeldSlide] = useState<number | null>(null);
  const [exclamations, setExclamations] = useState<readonly Exclamation[]>([]);

  useEffect(
    () => followExclamations(listen, () => loadExclamations(joinCode), setExclamations),
    [listen, joinCode],
  );

  // 送った「！」は、送った本人にも WebSocket で届いたときに一覧へ足す（ADR 047）
  async function submit(exclamation: Omit<NewExclamation, "username">) {
    const res = await join.exclamations.$post({
      param: { joinCode },
      json: username === "" ? exclamation : { ...exclamation, username },
    });
    if (res.status !== 201) throw new Error(`POST exclamations failed: ${res.status}`);
  }

  const slideNumber = slideToShow(currentSlide, heldSlide);
  const imageUrl =
    slideNumber === null ? undefined : presentation.slides[slideNumber - 1]?.imageUrl;
  return (
    <>
      {slideNumber !== null && imageUrl !== undefined && (
        <CommentScreen
          view="presenting"
          slideNumber={slideNumber}
          slideImageUrl={imageUrl}
          exclamations={exclamationsOnSlide(exclamations, slideNumber)}
          onSubmit={submit}
          onInputOpenChange={(open) => setHeldSlide(open ? slideNumber : null)}
        />
      )}
      <ConnectionLostNotice status={status} />
    </>
  );
}

// 終了したあとは「！」を送れないので、WebSocket のメッセージは受けず、開いたときに1回だけ引く
// 出したスライドの数はメッセージで届かないので、発表も「！」の一覧と同時に引き直す
// 切れたことは、切り替える部分（JoinSwitch）が出す
function LoadedReadOnlyComment({ joinCode }: { joinCode: string }) {
  const presentationLookup = useAudiencePresentation(joinCode);
  const exclamationsLookup = usePresentationLookup(joinCode, loadExclamations);
  const [slideNumber, setSlideNumber] = useState(1);
  if (presentationLookup.status !== "found") {
    return <LookupFallback status={presentationLookup.status} />;
  }
  if (exclamationsLookup.status !== "found") {
    return <LookupFallback status={exclamationsLookup.status} />;
  }
  const { presentation } = presentationLookup;
  const { exclamations } = exclamationsLookup.presentation;

  // 発表者が出したスライドは、1から maxShownSlide まで
  const lastSlideNumber = presentation.maxShownSlide;
  const imageUrl = presentation.slides[slideNumber - 1]?.imageUrl;
  if (imageUrl === undefined) return null;
  return (
    <CommentScreen
      view="read-only"
      slideNumber={slideNumber}
      lastSlideNumber={lastSlideNumber}
      slideImageUrl={imageUrl}
      nextSlideImageUrl={
        slideNumber < lastSlideNumber ? (presentation.slides[slideNumber]?.imageUrl ?? null) : null
      }
      exclamations={exclamationsOnSlide(exclamations, slideNumber)}
      onPreviousSlide={() => setSlideNumber((current) => Math.max(1, current - 1))}
      onNextSlide={() => setSlideNumber((current) => Math.min(lastSlideNumber, current + 1))}
    />
  );
}
