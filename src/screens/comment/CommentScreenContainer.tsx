import type { Exclamation, NewExclamation } from "@shared/exclamation";
import type { AudiencePresentation } from "@shared/presentation";
import { useState } from "react";
import { client } from "../../api";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { usePresentationConnection } from "../../features/sync/usePresentationConnection";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import { usePresentationLookup } from "../presentation-switch/usePresentationLookup";
import {
  addExclamations,
  currentSlideAfter,
  exclamationsOnSlide,
  slideToShow,
} from "./comment-state";
import { CommentScreen } from "./CommentScreen";

const join = client.api.join[":joinCode"];

async function loadPresentation(joinCode: string): Promise<AudiencePresentation | null> {
  const res = await join.$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET join failed: ${res.status}`);
  return res.json();
}

export function CommentScreenContainer({
  joinCode,
  username,
}: {
  joinCode: string;
  username: string;
}) {
  // 切り替える部分が引いた発表は準備中のときのものかもしれないので、現在のスライドを引き直す
  const lookup = usePresentationLookup(joinCode, loadPresentation);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  return (
    <ConnectedComment joinCode={joinCode} username={username} presentation={lookup.presentation} />
  );
}

function ConnectedComment({
  joinCode,
  username,
  presentation,
}: {
  joinCode: string;
  username: string;
  presentation: AudiencePresentation;
}) {
  const [currentSlide, setCurrentSlide] = useState(presentation.currentSlide);
  const [heldSlide, setHeldSlide] = useState<number | null>(null);
  const [exclamations, setExclamations] = useState<readonly Exclamation[]>([]);

  async function loadExclamations() {
    const res = await join.exclamations.$get({ param: { joinCode } });
    if (res.status !== 200) return;
    const list = await res.json();
    setExclamations((current) => addExclamations(current, list.exclamations));
  }

  const status = usePresentationConnection(
    { kind: "join", joinCode },
    {
      // 先に取ると、取ってからつなぐまでの間に届いた「！」を落とすので、つないでから取る
      // 取れなかったときは何も出さず、次につなぎ直したときに取り直す
      onOpen: () => {
        loadExclamations().catch(() => {});
      },
      onMessage: (message) => {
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
