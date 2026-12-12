import type { ExclamationList, ExclamationWords } from "@shared/exclamation";
import type { AudiencePresentation, PresenterPresentation } from "@shared/presentation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { client } from "../../api";
import { useNotice } from "../../components/Notice";
import { openDisplayWindow } from "../../features/display-window/open-display-window";
import { countWords } from "../../features/exclamation/word-cloud";
import { WordCloud } from "../../features/exclamation/WordCloud";
import { joinUrl } from "../../features/presentation-links/join-url";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import {
  type PresentationLookup,
  usePresentationLookup,
} from "../presentation-switch/usePresentationLookup";
import { countByKind, groupBySlide } from "./review-exclamations";
import { type ReviewContent, ReviewScreen } from "./ReviewScreen";
import { useHtmlExport } from "./useHtmlExport";

const WORDS_SETTLED_MS = 30_000;
const COPY_FAILED_MESSAGE = "参加リンクをコピーできませんでした";

type ReviewData = Omit<ReviewContent, "wordCloud"> & {
  exclamationWords: ExclamationWords[];
};

type Presentation = PresenterPresentation | AudiencePresentation;

// 言葉が出そろったあとで「！」の一覧だけを取り直せるよう、引いた発表も持っておく
type LoadedReview = { presentation: Presentation; review: ReviewData };

function reviewFrom(
  presentation: Presentation,
  { exclamations, exclamationWords, reactions, timeOrigin }: ExclamationList,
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
    slides: groupBySlide(presentation.slides, exclamations, reactions),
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

// 発表は切り替える部分が終了してから引き直しているので、「！」の一覧だけを引く
function loadPresenterReview(
  presenterToken: string,
  presentation: PresenterPresentation,
): Promise<LoadedReview | null> {
  return loadReview(Promise.resolve(presentation), loadPresenterList(presenterToken));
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

// presentation は、切り替える部分が終了してから引いた発表
type PresenterReviewProps = {
  presenterToken: string;
  presentation: PresenterPresentation;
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

function PresenterReview({ presenterToken, presentation, onDisplayOpen }: PresenterReviewProps) {
  const load = useCallback((key: string) => loadPresenterReview(key, presentation), [presentation]);
  const lookup = useSettledReview(presenterToken, load, loadPresenterList);
  const words = useReviewWords(lookup);
  const htmlExport = useHtmlExport();
  const notice = useNotice();

  // 画面は WebSocket のメッセージで発表者ツール画面に替わるので、応答は失敗を出すことにだけ使う
  async function resume() {
    onDisplayOpen(openDisplayWindow(presentation.joinCode));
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
      joinUrl={joinUrl(presentation.joinCode)}
      onCopyJoinLinkFailed={() => notice.show(COPY_FAILED_MESSAGE)}
      exportHtmlStatus={htmlExport.status}
      onExportHtml={() => htmlExport.run(lookup.presentation)}
      onResume={() => void resume()}
    />
  );
}

function AudienceReview({ joinCode }: { joinCode: string }) {
  const lookup = useSettledReview(joinCode, loadAudienceReview, loadAudienceList);
  const words = useReviewWords(lookup);
  const notice = useNotice();
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  const { exclamationWords: _, ...review } = lookup.presentation;
  return (
    <ReviewScreen
      view="audience"
      {...review}
      wordCloud={<WordCloud words={words} variant="review" />}
      joinUrl={joinUrl(joinCode)}
      onCopyJoinLinkFailed={() => notice.show(COPY_FAILED_MESSAGE)}
    />
  );
}
