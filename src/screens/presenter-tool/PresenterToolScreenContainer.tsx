import type { Exclamation, ExclamationWords } from "@shared/exclamation";
import type { PresenterPresentation } from "@shared/presentation";
import type { PresenterTimer } from "@shared/timer";
import { useEffect, useMemo, useState } from "react";
import { client } from "../../api";
import { openDisplayWindow } from "../../features/display-window/open-display-window";
import {
  type SlideStep,
  slideNumberAfter,
  useSlideKeyListener,
} from "../../features/display-window/slide-keys";
import { addExclamationWords, countWords } from "../../features/exclamation/word-cloud";
import { WordCloud } from "../../features/exclamation/WordCloud";
import { joinUrl } from "../../features/presentation-links/join-url";
import { useNotice, usePersistentNotice } from "../../components/Notice";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { usePresentationConnection } from "../../features/sync/usePresentationConnection";
import { elapsedTime } from "./elapsed-time";
import { EndPresentation } from "./end-presentation";
import { PresenterToolScreen } from "./PresenterToolScreen";
import {
  addExclamations,
  changeReactionCounts,
  reactionCountsFromList,
  type ReactionCountsById,
  recentExclamations,
  textlessExclamationGroups,
} from "./recent-exclamations";
import { TimerSync } from "./timer-sync";
import {
  addLoadedDeadlines,
  addReceivedDeadlines,
  type ExtractionDeadlines,
  wordExtractionDeadline,
} from "./word-extraction";

type PresenterToolScreenContainerProps = {
  presenterToken: string;
  // 切り替える部分が、発表中になってから引いた発表
  presentation: PresenterPresentation;
  displayOpenFailed: boolean;
  onDisplayOpen: (opened: boolean) => void;
};

// 経過時間が動いている間、秒の表示が変わる時点ごとに今の時刻を返し直す
function useNow(timerStartedAt: number | null): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (timerStartedAt === null) return;
    let timeout: number;
    const tick = () => {
      const now = Date.now();
      setNow(now);
      timeout = window.setTimeout(tick, 1000 - (Math.max(0, now - timerStartedAt) % 1000));
    };
    tick();
    return () => window.clearTimeout(timeout);
  }, [timerStartedAt]);
  return now;
}

export function PresenterToolScreenContainer({
  presenterToken,
  presentation,
  displayOpenFailed,
  onDisplayOpen,
}: PresenterToolScreenContainerProps) {
  const param = { presenterToken };
  const presenter = client.api.presenter[":presenterToken"];

  const [currentSlide, setCurrentSlide] = useState(presentation.currentSlide ?? 1);
  const [exclamations, setExclamations] = useState<readonly Exclamation[]>([]);
  // 言葉は「！」より少し遅れて届く
  const [exclamationWords, setExclamationWords] = useState<readonly ExclamationWords[]>([]);
  const [reactionCounts, setReactionCounts] = useState<ReactionCountsById>(() => new Map());
  const [exclamationsLoaded, setExclamationsLoaded] = useState(false);
  const [extractionDeadlines, setExtractionDeadlines] = useState<ExtractionDeadlines>(
    () => new Map(),
  );
  const [extractionCheckedAt, setExtractionCheckedAt] = useState(Date.now);
  const [timer, setTimer] = useState<PresenterTimer | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [ending, setEnding] = useState(false);
  const [endPresentation] = useState(() => new EndPresentation(setEnding));
  const notice = useNotice();
  const [timerSync] = useState(
    () =>
      new TimerSync(async () => {
        const res = await presenter.timer.$get({ param });
        if (res.status !== 200) throw new Error(`GET timer failed: ${res.status}`);
        return res.json();
      }, setTimer),
  );

  async function loadExclamations() {
    const res = await presenter.exclamations.$get({ param });
    if (res.status !== 200) throw new Error(`GET exclamations failed: ${res.status}`);
    const list = await res.json();
    const now = Date.now();
    setExclamations((current) => addExclamations(current, list.exclamations));
    setExclamationWords((current) => addExclamationWords(current, list.exclamationWords));
    setReactionCounts(reactionCountsFromList(list.reactions));
    setExclamationsLoaded(true);
    setExtractionDeadlines((current) => addLoadedDeadlines(current, list.exclamations, now));
    setExtractionCheckedAt(now);
  }

  const status = usePresentationConnection(
    { kind: "presenter", presenterToken },
    {
      // つないでから取る。先に取ると、取ってからつなぐまでの間の変化を受け取れない
      onOpen: () => {
        setLoadFailed(false);
        Promise.all([timerSync.load(), loadExclamations()]).catch(() => setLoadFailed(true));
      },
      onMessage: (message) => {
        switch (message.type) {
          case "snapshot":
          case "state_changed":
          case "current_slide_changed":
            if (message.currentSlide !== null) setCurrentSlide(message.currentSlide);
            break;
          case "exclamation_added": {
            const now = Date.now();
            setExclamations((current) => addExclamations(current, [message.exclamation]));
            setExtractionDeadlines((current) =>
              addReceivedDeadlines(current, [message.exclamation], now),
            );
            setExtractionCheckedAt(now);
            break;
          }
          case "exclamation_words_added": {
            const { exclamationId, words } = message;
            setExclamationWords((current) =>
              addExclamationWords(current, [{ exclamationId, words }]),
            );
            setExtractionCheckedAt(Date.now());
            break;
          }
          case "exclamation_reactions_changed":
            setReactionCounts((current) => changeReactionCounts(current, message));
            break;
          case "timer_changed":
            timerSync.receive({ timerStartedAt: message.timerStartedAt });
            break;
          // PDF の入れ直しは準備中だけなので、発表中のこの画面には届かない
          case "slides_changed":
            break;
        }
      },
    },
  );

  usePersistentNotice(
    loadFailed ? "最新の状態を取得できませんでした。ページを再読み込みしてください" : null,
  );
  usePersistentNotice(
    displayOpenFailed
      ? "発表画面を開けませんでした。メニューの「発表画面を開く」から開いてください"
      : null,
  );

  const now = useNow(timer?.timerStartedAt ?? null);
  // 経過時間で毎秒描き直すので、「！」か言葉が届いたときだけ数え直し、ワードクラウドの配置や横レーンを決め直させない
  const cloudWords = useMemo(
    () => countWords(exclamations, exclamationWords),
    [exclamations, exclamationWords],
  );
  const textlessExclamations = useMemo(
    () => textlessExclamationGroups(exclamations),
    [exclamations],
  );
  const extractionDeadline = useMemo(
    () =>
      wordExtractionDeadline(
        exclamations,
        exclamationWords,
        extractionDeadlines,
        extractionCheckedAt,
      ),
    [exclamations, exclamationWords, extractionDeadlines, extractionCheckedAt],
  );

  useEffect(() => {
    if (extractionDeadline === null) return;
    const timeout = window.setTimeout(
      () => setExtractionCheckedAt(Math.max(extractionDeadline, Date.now())),
      Math.max(0, extractionDeadline - Date.now()),
    );
    return () => window.clearTimeout(timeout);
  }, [extractionDeadline]);

  // 画面は WebSocket のメッセージで変わるので、応答は失敗を出すことにだけ使う
  async function operate(failureMessage: string, send: () => Promise<{ status: number }>) {
    notice.hide(failureMessage);
    const succeeded = await send().then(
      (res) => res.status === 200,
      () => false,
    );
    if (!succeeded) notice.show(failureMessage);
  }

  // current_slide_changed が届く前にもう一度押したときは、同じ番号をもう一度送る
  function switchSlide(step: SlideStep) {
    const slideNumber = slideNumberAfter(step, currentSlide, presentation.slides.length);
    if (slideNumber === null) return;
    return operate("スライドを切り替えられませんでした", () =>
      presenter["current-slide"].$put({ param, json: { slideNumber } }),
    );
  }

  function end() {
    const failureMessage = "発表を終了できませんでした";
    void endPresentation.run({
      onBeforeSend: () => notice.hide(failureMessage),
      send: () => presenter.end.$post({ param }),
      onFailure: () => notice.show(failureMessage),
    });
  }

  useSlideKeyListener(presentation.joinCode, (direction) => {
    void switchSlide(direction);
  });

  const exclamationsLoading = !exclamationsLoaded && !loadFailed;

  return (
    <>
      <PresenterToolScreen
        slides={presentation.slides}
        currentSlide={currentSlide}
        exclamations={recentExclamations(
          exclamations,
          // 一覧の応答の timeOrigin は使わない。この画面は、経過時間が動いていない間の「！」をすべて「開始前」と出す
          timer?.timerStartedAt ?? null,
          reactionCounts,
        )}
        textlessExclamations={textlessExclamations}
        exclamationsLoading={exclamationsLoading}
        elapsedTime={timer === null ? undefined : elapsedTime(timer.timerStartedAt, now)}
        wordCloud={
          <WordCloud
            words={cloudWords}
            variant="presenterTool"
            emptyText="コメントはまだありません"
            loading={exclamationsLoading}
            extracting={extractionDeadline !== null}
          />
        }
        joinUrl={joinUrl(presentation.joinCode)}
        ending={ending}
        onSwitchSlide={switchSlide}
        onOpenDisplay={() => onDisplayOpen(openDisplayWindow(presentation.joinCode))}
        onCopyJoinLinkFailed={() => notice.show("参加リンクをコピーできませんでした")}
        onStartTimer={() =>
          operate("計測を開始できませんでした", () => presenter.timer.start.$post({ param }))
        }
        onResetTimer={() =>
          operate("経過時間をリセットできませんでした", () =>
            presenter.timer.reset.$post({ param }),
          )
        }
        onPrepare={() =>
          operate("準備に戻れませんでした", () => presenter.prepare.$post({ param }))
        }
        onEnd={end}
      />
      <ConnectionLostNotice status={status} />
    </>
  );
}
