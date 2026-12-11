import type { ExclamationList, ExclamationWords } from "@shared/exclamation";
import type { AudiencePresentation, PresenterPresentation } from "@shared/presentation";
import { useEffect, useMemo, useState } from "react";
import { client } from "../../api";
import { useNotice } from "../../components/Notice";
import { openDisplayWindow } from "../../features/display-window/open-display-window";
import { countWords } from "../../features/exclamation/word-cloud";
import { WordCloud } from "../../features/exclamation/WordCloud";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import {
  type PresentationLookup,
  usePresentationLookup,
} from "../presentation-switch/usePresentationLookup";
import { countByKind, groupBySlide } from "./review-exclamations";
import { type ReviewContent, ReviewScreen } from "./ReviewScreen";
import { useHtmlExport } from "./useHtmlExport";

const WORDS_SETTLED_MS = 30_000;

type ReviewData = Omit<ReviewContent, "wordCloud"> & {
  exclamationWords: ExclamationWords[];
};

function reviewFrom(
  presentation: PresenterPresentation | AudiencePresentation,
  { exclamations, exclamationWords, timeOrigin }: ExclamationList,
): ReviewData {
  const { startedAt, endedAt } = presentation;
  // 終了した発表ではどれも入っている
  if (startedAt === null || endedAt === null || timeOrigin === null) {
    throw new Error("Ended presentation has no times");
  }
  return {
    presentationName: presentation.presentationName,
    presenterName: presentation.presenterName,
    startedAt,
    endedAt,
    slides: groupBySlide(presentation.slides, exclamations),
    timeOrigin,
    exclamationCounts: countByKind(exclamations),
    exclamationWords,
  };
}

// URL を開いたあとで終了した発表は、切り替える部分が持つ応答に終了の時刻がないので、ここで引き直す
async function loadPresenterReview(presenterToken: string): Promise<ReviewData | null> {
  const param = { presenterToken };
  const [presentationRes, listRes] = await Promise.all([
    client.api.presenter[":presenterToken"].$get({ param }),
    client.api.presenter[":presenterToken"].exclamations.$get({ param }),
  ]);
  if (presentationRes.status === 404 || listRes.status === 404) return null;
  if (presentationRes.status !== 200)
    throw new Error(`GET presenter failed: ${presentationRes.status}`);
  if (listRes.status !== 200) throw new Error(`GET exclamations failed: ${listRes.status}`);
  return reviewFrom(await presentationRes.json(), await listRes.json());
}

async function loadAudienceReview(joinCode: string): Promise<ReviewData | null> {
  const param = { joinCode };
  const [presentationRes, listRes] = await Promise.all([
    client.api.join[":joinCode"].$get({ param }),
    client.api.join[":joinCode"].exclamations.$get({ param }),
  ]);
  if (presentationRes.status === 404 || listRes.status === 404) return null;
  if (presentationRes.status !== 200) throw new Error(`GET join failed: ${presentationRes.status}`);
  if (listRes.status !== 200) throw new Error(`GET exclamations failed: ${listRes.status}`);
  return reviewFrom(await presentationRes.json(), await listRes.json());
}

// 言葉が出そろう前に開いたときは、出そろったあとでもう1回取り直す
// load は描くたびに作り直さない関数を渡す
function useSettledReview(
  key: string,
  load: (key: string) => Promise<ReviewData | null>,
): PresentationLookup<ReviewData> {
  const lookup = usePresentationLookup(key, load);
  const [settled, setSettled] = useState<ReviewData | null>(null);
  useEffect(() => {
    if (lookup.status !== "found") return;
    const delay = lookup.presentation.endedAt + WORDS_SETTLED_MS - Date.now();
    if (delay <= 0) return;
    let ignore = false;
    const timeout = window.setTimeout(() => {
      load(key).then(
        (review) => {
          if (!ignore && review !== null) setSettled(review);
        },
        () => {},
      );
    }, delay);
    return () => {
      ignore = true;
      window.clearTimeout(timeout);
    };
  }, [lookup, key, load]);
  return useMemo(
    () =>
      settled === null || lookup.status !== "found"
        ? lookup
        : { status: "found", presentation: settled },
    [lookup, settled],
  );
}

// 言葉はデータに持たず、表示する所で「！」から作る
function useReviewWords(lookup: PresentationLookup<ReviewData>) {
  return useMemo(
    () =>
      lookup.status === "found"
        ? countWords(
            lookup.presentation.slides.flatMap((slide) => slide.exclamations),
            lookup.presentation.exclamationWords,
          )
        : [],
    [lookup],
  );
}

type PresenterReviewProps = {
  presenterToken: string;
  joinCode: string;
  onDisplayOpen: (opened: boolean) => void;
};

type ReviewScreenContainerProps =
  | ({ view: "presenter" } & PresenterReviewProps)
  | { view: "audience"; joinCode: string };

export function ReviewScreenContainer(props: ReviewScreenContainerProps) {
  return props.view === "presenter" ? (
    <PresenterReview {...props} />
  ) : (
    <AudienceReview joinCode={props.joinCode} />
  );
}

function PresenterReview({ presenterToken, joinCode, onDisplayOpen }: PresenterReviewProps) {
  const lookup = useSettledReview(presenterToken, loadPresenterReview);
  const words = useReviewWords(lookup);
  const htmlExport = useHtmlExport();
  const notice = useNotice();

  // 画面は WebSocket のメッセージで発表者ツール画面に替わるので、応答は失敗を出すことにだけ使う
  async function resume() {
    onDisplayOpen(openDisplayWindow(joinCode));
    const succeeded = await client.api.presenter[":presenterToken"].resume
      .$post({ param: { presenterToken } })
      .then(
        (res) => res.status === 200,
        () => false,
      );
    if (!succeeded) notice.show("発表に戻れませんでした");
  }

  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  const { exclamationWords: _, ...review } = lookup.presentation;
  return (
    <ReviewScreen
      view="presenter"
      {...review}
      wordCloud={<WordCloud words={words} variant="review" />}
      exportHtmlStatus={htmlExport.status}
      onExportHtml={() => htmlExport.run(lookup.presentation)}
      onResume={() => void resume()}
    />
  );
}

function AudienceReview({ joinCode }: { joinCode: string }) {
  const lookup = useSettledReview(joinCode, loadAudienceReview);
  const words = useReviewWords(lookup);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  const { exclamationWords: _, ...review } = lookup.presentation;
  return (
    <ReviewScreen
      view="audience"
      {...review}
      wordCloud={<WordCloud words={words} variant="review" />}
    />
  );
}
