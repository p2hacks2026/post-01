import type { ExclamationList, ExclamationWords } from "@shared/exclamation";
import type { PresenterPresentation } from "@shared/presentation";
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
import { ReviewScreen, type ReviewScreenProps } from "./ReviewScreen";
import { useHtmlExport } from "./useHtmlExport";

const WORDS_SETTLED_MS = 30_000;

type ReviewSource = {
  presentation: PresenterPresentation & { startedAt: number; endedAt: number };
  list: ExclamationList & { timeOrigin: number };
};

type ReviewData = Omit<ReviewScreenProps, "wordCloud" | "exportHtmlStatus" | "onExportHtml"> & {
  exclamationWords: ExclamationWords[];
};

async function loadExclamationList(presenterToken: string): Promise<ExclamationList | null> {
  const res = await client.api.presenter[":presenterToken"].exclamations.$get({
    param: { presenterToken },
  });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`GET exclamations failed: ${res.status}`);
  return res.json();
}

function endedSource(presentation: PresenterPresentation, list: ExclamationList): ReviewSource {
  const { startedAt, endedAt } = presentation;
  const { timeOrigin } = list;
  // 終了した発表ではどれも入っている
  if (startedAt === null || endedAt === null || timeOrigin === null) {
    throw new Error("Ended presentation has no times");
  }
  return { presentation: { ...presentation, startedAt, endedAt }, list: { ...list, timeOrigin } };
}

// 開いたあとで終了した発表は、切り替える部分が引いた発表に終了の時刻がないので、引き直す
async function loadReview(
  presenterToken: string,
  openedPresentation: PresenterPresentation | null,
): Promise<ReviewSource | null> {
  const [presentation, list] = await Promise.all([
    openedPresentation ?? loadPresenterPresentation(presenterToken),
    loadExclamationList(presenterToken),
  ]);
  if (presentation === null || list === null) return null;
  return endedSource(presentation, list);
}

function toReviewData({ presentation, list }: ReviewSource): ReviewData {
  return {
    presentationName: presentation.presentationName,
    presenterName: presentation.presenterName,
    startedAt: presentation.startedAt,
    endedAt: presentation.endedAt,
    slides: groupBySlide(presentation.slides, list.exclamations),
    timeOrigin: list.timeOrigin,
    exclamationCounts: countByKind(list.exclamations),
    exclamationWords: list.exclamationWords,
  };
}

// 言葉が出そろう前に開いたときは、出そろったあとで「！」の一覧だけをもう1回取り直す
function useSettledReview(
  presenterToken: string,
  openedPresentation: PresenterPresentation | null,
): PresentationLookup<ReviewData> {
  const load = useCallback(
    (key: string) => loadReview(key, openedPresentation),
    [openedPresentation],
  );
  const lookup = usePresentationLookup(presenterToken, load);
  const [settled, setSettled] = useState<ReviewSource | null>(null);
  useEffect(() => {
    if (lookup.status !== "found") return;
    const { presentation } = lookup.presentation;
    const delay = presentation.endedAt + WORDS_SETTLED_MS - Date.now();
    if (delay <= 0) return;
    let ignore = false;
    const timeout = window.setTimeout(() => {
      loadExclamationList(presenterToken)
        .then((list) => {
          if (!ignore && list !== null) setSettled(endedSource(presentation, list));
        })
        .catch(() => {});
    }, delay);
    return () => {
      ignore = true;
      window.clearTimeout(timeout);
    };
  }, [lookup, presenterToken]);
  return useMemo(() => {
    if (lookup.status !== "found") return lookup;
    return { status: "found", presentation: toReviewData(settled ?? lookup.presentation) };
  }, [lookup, settled]);
}

// openedPresentation は切り替える部分が開いたときに引いた発表で、そのあとで状態が変わったときは null
export function ReviewScreenContainer({
  presenterToken,
  openedPresentation,
}: {
  presenterToken: string;
  openedPresentation: PresenterPresentation | null;
}) {
  const lookup = useSettledReview(presenterToken, openedPresentation);
  const htmlExport = useHtmlExport();
  // 言葉はデータに持たず、表示する所で「！」から作る
  const words = useMemo(
    () =>
      lookup.status === "found"
        ? countWords(
            lookup.presentation.slides.flatMap((slide) => slide.exclamations),
            lookup.presentation.exclamationWords,
          )
        : [],
    [lookup],
  );
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  const { exclamationWords: _, ...review } = lookup.presentation;
  return (
    <ReviewScreen
      {...review}
      wordCloud={<WordCloud words={words} variant="review" />}
      exportHtmlStatus={htmlExport.status}
      onExportHtml={() => htmlExport.run(lookup.presentation)}
    />
  );
}
