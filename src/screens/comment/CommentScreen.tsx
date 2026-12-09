import type { Exclamation, NewExclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { useEffect, useEffectEvent, useReducer, useState } from "react";
import { ExclamationMarker } from "../../features/exclamation/ExclamationMarker";
import { SlideExclamation } from "../../features/exclamation/SlideExclamation";
import { CommentInput } from "./CommentInput";
import { CommentSlide } from "./CommentSlide";
import { commentReducer, initialCommentState } from "./comment-state";
import { KindBar } from "./KindBar";

// スライド番号とユーザーネームは、呼ぶ側が足して送る
export type ExclamationInput = Pick<NewExclamation, "position" | "kind"> & { text: string };

const JUST_SENT_BUBBLE_MS = 3000;

type Props = {
  slideImageUrl: string;
  // slideImageUrl のスライドに置かれた「！」
  exclamations: Exclamation[];
  // 送った「！」で解決し、失敗したら reject する。解決するまで、入力の枠と種類のバーを操作できない
  onSend: (input: ExclamationInput) => Promise<Exclamation>;
  // 入力の枠が出ているかどうかを、画面を開いたときと開閉したときに呼ぶ。開いたときは false で呼ぶので、同じ値が続くことがある。
  // 枠が出ている間は、呼ぶ側が slideImageUrl を切り替えない
  onInputOpenChange: (open: boolean) => void;
};

export function CommentScreen({ slideImageUrl, exclamations, onSend, onInputOpenChange }: Props) {
  const [selectedKind, setSelectedKind] = useState<ExclamationKindId>(EXCLAMATION_KINDS[0].id);
  const [state, dispatch] = useReducer(commentReducer, initialCommentState);
  const { draft, pinnedId, justSent } = state;

  const [shownSlideImageUrl, setShownSlideImageUrl] = useState(slideImageUrl);
  if (shownSlideImageUrl !== slideImageUrl) {
    setShownSlideImageUrl(slideImageUrl);
    dispatch({ type: "slideChanged" });
  }

  const inputOpen = draft !== null;
  const notifyInputOpenChange = useEffectEvent(onInputOpenChange);
  useEffect(() => {
    notifyInputOpenChange(inputOpen);
  }, [inputOpen]);

  useEffect(() => {
    if (justSent === null) return;
    const timer = setTimeout(() => dispatch({ type: "justSentExpired" }), JUST_SENT_BUBBLE_MS);
    return () => clearTimeout(timer);
  }, [justSent]);

  async function send(text: string) {
    if (draft === null || draft.status === "sending") return;
    dispatch({ type: "sendStarted" });
    try {
      const sent = await onSend({ position: draft.position, kind: selectedKind, text });
      dispatch({ type: "sendSucceeded", exclamation: sent });
    } catch {
      dispatch({ type: "sendFailed" });
    }
  }

  // 送った「！」が一覧に届く前でも、送った直後の吹き出しを出す
  const shownExclamations =
    justSent === null || exclamations.some(({ id }) => id === justSent.id)
      ? exclamations
      : [...exclamations, justSent];

  return (
    // 押した要素が main かスライドと種類のバーを囲む div のときだけ、スライドの外の余白を押したことにする
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <main
      className="flex h-dvh items-center justify-center overflow-hidden bg-dark-bg p-6 text-dark-text"
      onClick={(event) => {
        if (
          event.target === event.currentTarget ||
          event.target === event.currentTarget.firstChild
        ) {
          dispatch({ type: "outsidePressed" });
        }
      }}
    >
      {/*
        スライドの幅は、画面の幅、max-w-5xl、画面の高さから決まる幅のうち一番狭いものにする。
        10rem は上下の p-6、スライドと種類のバーの間の gap-12、種類のバーの h-16 を足した高さで、これらを変えたら合わせる
      */}
      <div className="flex w-[min(100%,var(--container-5xl),(100dvh_-_10rem)*16/9)] flex-col gap-12">
        <CommentSlide
          imageUrl={slideImageUrl}
          onPress={(position) => dispatch({ type: "slidePressed", position })}
        >
          {shownExclamations.map((exclamation) => (
            <SlideExclamation
              key={exclamation.id}
              exclamation={exclamation}
              bubbleOpen={exclamation.id === pinnedId || exclamation.id === justSent?.id}
              onPress={() => dispatch({ type: "exclamationPressed", exclamation })}
            />
          ))}
          {draft !== null && (
            <ExclamationMarker
              position={draft.position}
              kind={selectedKind}
              panel={<CommentInput status={draft.status} onSubmit={send} />}
            />
          )}
        </CommentSlide>
        <KindBar
          value={selectedKind}
          onValueChange={setSelectedKind}
          disabled={draft?.status === "sending"}
        />
      </div>
    </main>
  );
}
