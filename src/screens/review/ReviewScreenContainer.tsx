import type { ExclamationWords } from "@shared/exclamation";
import { useEffect, useMemo, useState } from "react";
import { client } from "../../api";
import { countWords } from "../../features/exclamation/word-cloud";
import { WordCloud } from "../../features/exclamation/WordCloud";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import {
  type PresentationLookup,
  usePresentationLookup,
} from "../presentation-switch/usePresentationLookup";
import { countByKind, groupBySlide } from "./review-exclamations";
import { ReviewScreen, type ReviewScreenProps } from "./ReviewScreen";
import { useHtmlExport } from "./useHtmlExport";

// 終了の直前に届いた「！」の言葉も、終了から30秒たてば保存し終えている
const WORDS_SETTLED_MS = 30_000;

type ReviewData = Omit<ReviewScreenProps, "wordCloud" | "exportHtmlStatus" | "onExportHtml"> & {
  exclamationWords: ExclamationWords[];
};

// 発表者用 URL を開いたあとで終了した発表は、切り替える部分が持つ応答に終了の時刻がないので、ここで引き直す
async function loadReview(presenterToken: string): Promise<ReviewData | null> {
  const param = { presenterToken };
  const [presentationRes, listRes] = await Promise.all([
    client.api.presenter[":presenterToken"].$get({ param }),
    client.api.presenter[":presenterToken"].exclamations.$get({ param }),
  ]);
  if (presentationRes.status === 404 || listRes.status === 404) return null;
  if (presentationRes.status !== 200)
    throw new Error(`GET presenter failed: ${presentationRes.status}`);
  if (listRes.status !== 200) throw new Error(`GET exclamations failed: ${listRes.status}`);
  const presentation = await presentationRes.json();
  const { exclamations, exclamationWords, timeOrigin } = await listRes.json();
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

// 言葉が出そろう前に開いたときは、出そろったあとでもう1回取り直す
function useSettledReview(presenterToken: string): PresentationLookup<ReviewData> {
  const lookup = usePresentationLookup(presenterToken, loadReview);
  const [settled, setSettled] = useState<ReviewData | null>(null);
  useEffect(() => {
    if (lookup.status !== "found") return;
    const delay = lookup.presentation.endedAt + WORDS_SETTLED_MS - Date.now();
    if (delay <= 0) return;
    let ignore = false;
    const timeout = window.setTimeout(() => {
      loadReview(presenterToken).then(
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
  }, [lookup, presenterToken]);
  return useMemo(
    () =>
      settled === null || lookup.status !== "found"
        ? lookup
        : { status: "found", presentation: settled },
    [lookup, settled],
  );
}

export function ReviewScreenContainer({ presenterToken }: { presenterToken: string }) {
  const lookup = useSettledReview(presenterToken);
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
      wordCloud={<WordCloud words={words} />}
      exportHtmlStatus={htmlExport.status}
      onExportHtml={() => htmlExport.run(lookup.presentation)}
    />
  );
}
