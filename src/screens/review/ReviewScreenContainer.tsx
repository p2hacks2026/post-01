import type { ExclamationList, ExclamationWords } from "@shared/exclamation";
import type { AudiencePresentation, PresenterPresentation } from "@shared/presentation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { client } from "../../api";
import { countWords } from "../../features/exclamation/word-cloud";
import { WordCloud } from "../../features/exclamation/WordCloud";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import {
  type PresentationLookup,
  usePresentationLookup,
} from "../presentation-switch/usePresentationLookup";
import { loadPresenterPresentation } from "../presentation-switch/usePresenterPresentation";
import { countByKind, groupBySlide } from "./review-exclamations";
import { type ReviewContent, ReviewScreen } from "./ReviewScreen";
import { useHtmlExport } from "./useHtmlExport";

const WORDS_SETTLED_MS = 30_000;

type ReviewData = Omit<ReviewContent, "wordCloud"> & {
  exclamationWords: ExclamationWords[];
};

type Presentation = PresenterPresentation | AudiencePresentation;

// 言葉が出そろったあとで「！」の一覧だけを取り直せるよう、引いた発表も持っておく
type LoadedReview = { presentation: Presentation; review: ReviewData };

function reviewFrom(
  presentation: Presentation,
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

async function loadPresenterList(presenterToken: string): Promise<ExclamationList | null> {
  const res = await client.api.presenter[":presenterToken"].exclamations.$get({
    param: { presenterToken },
  });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET exclamations failed: ${res.status}`);
  return res.json();
}

async function loadAudienceList(joinCode: string): Promise<ExclamationList | null> {
  const res = await client.api.join[":joinCode"].exclamations.$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET exclamations failed: ${res.status}`);
  return res.json();
}

async function loadAudiencePresentation(joinCode: string): Promise<AudiencePresentation | null> {
  const res = await client.api.join[":joinCode"].$get({ param: { joinCode } });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET join failed: ${res.status}`);
  return res.json();
}

async function loadReview(
  presentationPromise: Promise<Presentation | null>,
  listPromise: Promise<ExclamationList | null>,
): Promise<LoadedReview | null> {
  const [presentation, list] = await Promise.all([presentationPromise, listPromise]);
  if (presentation === null || list === null) return null;
  return { presentation, review: reviewFrom(presentation, list) };
}

// 開いたあとで終了した発表は、切り替える部分が引いた発表に終了の時刻がないので、引き直す
function loadPresenterReview(
  presenterToken: string,
  openedPresentation: PresenterPresentation | null,
): Promise<LoadedReview | null> {
  return loadReview(
    openedPresentation === null
      ? loadPresenterPresentation(presenterToken)
      : Promise.resolve(openedPresentation),
    loadPresenterList(presenterToken),
  );
}

function loadAudienceReview(joinCode: string): Promise<LoadedReview | null> {
  return loadReview(loadAudiencePresentation(joinCode), loadAudienceList(joinCode));
}

// 言葉が出そろう前に開いたときは、出そろったあとで「！」の一覧だけをもう1回取り直す
// load と loadList は描くたびに作り直さない関数を渡す
function useSettledReview(
  key: string,
  load: (key: string) => Promise<LoadedReview | null>,
  loadList: (key: string) => Promise<ExclamationList | null>,
): PresentationLookup<ReviewData> {
  const lookup = usePresentationLookup(key, load);
  const [settled, setSettled] = useState<ReviewData | null>(null);
  useEffect(() => {
    if (lookup.status !== "found") return;
    const { presentation, review } = lookup.presentation;
    const delay = review.endedAt + WORDS_SETTLED_MS - Date.now();
    if (delay <= 0) return;
    let ignore = false;
    const timeout = window.setTimeout(() => {
      loadList(key)
        .then((list) => {
          if (!ignore && list !== null) setSettled(reviewFrom(presentation, list));
        })
        .catch(() => {});
    }, delay);
    return () => {
      ignore = true;
      window.clearTimeout(timeout);
    };
  }, [lookup, key, loadList]);
  return useMemo(() => {
    if (lookup.status !== "found") return lookup;
    return { status: "found", presentation: settled ?? lookup.presentation.review };
  }, [lookup, settled]);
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

// openedPresentation は切り替える部分が開いたときに引いた発表で、そのあとで状態が変わったときは null
type ReviewScreenContainerProps =
  | {
      view: "presenter";
      presenterToken: string;
      openedPresentation: PresenterPresentation | null;
    }
  | { view: "audience"; joinCode: string };

export function ReviewScreenContainer(props: ReviewScreenContainerProps) {
  return props.view === "presenter" ? (
    <PresenterReview
      presenterToken={props.presenterToken}
      openedPresentation={props.openedPresentation}
    />
  ) : (
    <AudienceReview joinCode={props.joinCode} />
  );
}

function PresenterReview({
  presenterToken,
  openedPresentation,
}: {
  presenterToken: string;
  openedPresentation: PresenterPresentation | null;
}) {
  const load = useCallback(
    (key: string) => loadPresenterReview(key, openedPresentation),
    [openedPresentation],
  );
  const lookup = useSettledReview(presenterToken, load, loadPresenterList);
  const words = useReviewWords(lookup);
  const htmlExport = useHtmlExport();
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  const { exclamationWords: _, ...review } = lookup.presentation;
  return (
    <ReviewScreen
      view="presenter"
      {...review}
      wordCloud={<WordCloud words={words} variant="review" />}
      exportHtmlStatus={htmlExport.status}
      onExportHtml={() => htmlExport.run(lookup.presentation)}
    />
  );
}

function AudienceReview({ joinCode }: { joinCode: string }) {
  const lookup = useSettledReview(joinCode, loadAudienceReview, loadAudienceList);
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
