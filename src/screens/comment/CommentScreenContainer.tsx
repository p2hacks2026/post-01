import type { Exclamation, ExclamationList, NewExclamation } from "@shared/exclamation";
import type { AudiencePresentation } from "@shared/presentation";
import { useCallback, useEffect, useState } from "react";
import { client } from "../../api";
import { slideNumberAfter } from "../../features/display-window/slide-keys";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { usePresentationConnection } from "../../features/sync/usePresentationConnection";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import { useAudiencePresentation } from "../presentation-switch/useAudiencePresentation";
import { usePresentationLookup } from "../presentation-switch/usePresentationLookup";
import {
  addExclamations,
  currentSlideAfter,
  exclamationsOnSlide,
  slideToShow,
} from "./comment-state";
import { CommentScreen } from "./CommentScreen";

const join = client.api.join[":joinCode"];

async function loadExclamations(joinCode: string): Promise<ExclamationList | null> {
  const res = await join.exclamations.$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET exclamations failed: ${res.status}`);
  return res.json();
}

type CommentScreenContainerProps =
  | { view: "presenting"; joinCode: string; username: string }
  | { view: "read-only"; joinCode: string };

export function CommentScreenContainer(props: CommentScreenContainerProps) {
  // 切り替える部分が引いた発表は、開いたあとに状態や出したスライドが変わる前のものかもしれないので、引き直す
  const lookup = useAudiencePresentation(props.joinCode);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  return props.view === "presenting" ? (
    <ConnectedComment
      joinCode={props.joinCode}
      username={props.username}
      presentation={lookup.presentation}
      reloadPresentation={lookup.reload}
    />
  ) : (
    <LoadedReadOnlyComment joinCode={props.joinCode} presentation={lookup.presentation} />
  );
}

function ConnectedComment({
  joinCode,
  username,
  presentation,
  reloadPresentation,
}: {
  joinCode: string;
  username: string;
  presentation: AudiencePresentation;
  reloadPresentation: () => void;
}) {
  const [currentSlide, setCurrentSlide] = useState(presentation.currentSlide);
  const [heldSlide, setHeldSlide] = useState<number | null>(null);
  const [exclamations, setExclamations] = useState<readonly Exclamation[]>([]);

  const addListedExclamations = useCallback(
    () =>
      loadExclamations(joinCode).then((list) => {
        if (list === null) return;
        setExclamations((current) => addExclamations(current, list.exclamations));
      }),
    [joinCode],
  );

  // WebSocket の接続を待たずに出せるよう、開いたらすぐ取る
  useEffect(() => {
    addListedExclamations().catch(() => {});
  }, [addListedExclamations]);

  const status = usePresentationConnection(
    { kind: "join", joinCode },
    {
      // 取ってからつなぐまでの間に届いた「！」を落とさないよう、つないだあとにも取り直す
      // 取れなかったときは何も出さず、次につなぎ直したときに取り直す
      // snapshot では PDF を入れ直したことが分からないので、つなぎ直したら発表を引き直す
      onOpen: (isReconnect) => {
        addListedExclamations().catch(() => {});
        if (isReconnect) reloadPresentation();
      },
      onMessage: (message) => {
        if (message.type === "slides_changed") reloadPresentation();
        if (message.type === "exclamation_added") {
          setExclamations((current) => addExclamations(current, [message.exclamation]));
        } else {
          setCurrentSlide((previous) => currentSlideAfter(previous, message));
        }
      },
    },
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

// 終了したあとは「！」を送れないので、WebSocket にはつながず、開いたときに1回だけ引く
// 切れたことは、切り替える部分（JoinSwitch）が出す
function LoadedReadOnlyComment({
  joinCode,
  presentation,
}: {
  joinCode: string;
  presentation: AudiencePresentation;
}) {
  const lookup = usePresentationLookup(joinCode, loadExclamations);
  const [slideNumber, setSlideNumber] = useState(1);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  const { exclamations } = lookup.presentation;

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
      onSwitchSlide={(direction) =>
        setSlideNumber(
          (current) => slideNumberAfter(direction, current, lastSlideNumber) ?? current,
        )
      }
    />
  );
}
