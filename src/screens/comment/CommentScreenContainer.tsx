import type { Exclamation, ExclamationList, NewExclamation } from "@shared/exclamation";
import type { AudiencePresentation } from "@shared/presentation";
import { useEffect, useState } from "react";
import { client } from "../../api";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import type { SharedPresentationConnection } from "../../features/sync/useSharedPresentationConnection";
import { exclamationsOnSlide, slideToShow } from "./comment-state";
import { CommentScreen } from "./CommentScreen";
import { followExclamations } from "./follow-exclamations";
import type { ArrivedExclamation } from "./useExclamationBubbles";

const join = client.api.join[":joinCode"];

async function loadExclamations(joinCode: string): Promise<ExclamationList | null> {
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
  const [heldSlide, setHeldSlide] = useState<number | null>(null);
  const [exclamations, setExclamations] = useState<readonly Exclamation[]>([]);
  const [arrivedExclamations, setArrivedExclamations] = useState<readonly ArrivedExclamation[]>([]);

  useEffect(
    () =>
      followExclamations(
        listen,
        () => loadExclamations(joinCode),
        setExclamations,
        (exclamation) =>
          setArrivedExclamations((current) => [
            ...current,
            { exclamation, arrivedAt: performance.now() },
          ]),
      ),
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
          slideNumber={slideNumber}
          slideImageUrl={imageUrl}
          exclamations={exclamationsOnSlide(exclamations, slideNumber)}
          arrivedExclamations={arrivedExclamations}
          onSubmit={submit}
          onInputOpenChange={(open) => setHeldSlide(open ? slideNumber : null)}
        />
      )}
      <ConnectionLostNotice status={status} />
    </>
  );
}
