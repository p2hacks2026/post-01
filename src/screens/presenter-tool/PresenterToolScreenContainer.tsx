import type { Exclamation } from "@shared/exclamation";
import { joinPath, screenPath } from "@shared/paths";
import type { PresenterPresentation } from "@shared/presentation";
import type { PresenterTimer } from "@shared/timer";
import { useEffect, useMemo, useState } from "react";
import { client } from "../../api";
import { openDisplayWindow } from "../../features/display-window/open-display-window";
import { useSlideKeyListener } from "../../features/display-window/slide-keys";
import { countWords } from "../../features/exclamation/word-cloud";
import { WordCloud } from "../../features/exclamation/WordCloud";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { usePresentationConnection } from "../../features/sync/usePresentationConnection";
import { LookupFallback } from "../presentation-switch/LookupFallback";
import { usePresenterPresentation } from "../presentation-switch/usePresenterPresentation";
import { elapsedTime } from "./elapsed-time";
import { PresenterToolScreen } from "./PresenterToolScreen";
import { addExclamations, recentExclamations } from "./recent-exclamations";
import { TimerSync } from "./timer-sync";

const FAILURE_DISPLAY_MS = 5000;

type PresenterToolScreenContainerProps = {
  presenterToken: string;
  // 開始の確認で進んだときに、発表画面のウィンドウを開けなかったかどうか
  displayOpenFailed: boolean;
  // メニューの「発表画面を開く」で発表画面のウィンドウを開けたときに呼ぶ
  onDisplayOpen: () => void;
};

export function PresenterToolScreenContainer(props: PresenterToolScreenContainerProps) {
  // 切り替える部分が引いた発表は準備中のときのものかもしれないので、台本を引き直す
  const lookup = usePresenterPresentation(props.presenterToken);
  if (lookup.status !== "found") return <LookupFallback status={lookup.status} />;
  return <ConnectedPresenterTool {...props} presentation={lookup.presentation} />;
}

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

function ConnectedPresenterTool({
  presenterToken,
  presentation,
  displayOpenFailed,
  onDisplayOpen,
}: PresenterToolScreenContainerProps & { presentation: PresenterPresentation }) {
  const param = { presenterToken };
  const presenter = client.api.presenter[":presenterToken"];

  const [currentSlide, setCurrentSlide] = useState(presentation.currentSlide ?? 1);
  const [exclamations, setExclamations] = useState<readonly Exclamation[]>([]);
  const [timer, setTimer] = useState<PresenterTimer | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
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
    setExclamations((current) => addExclamations(current, list.exclamations));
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
          case "exclamation_added":
            setExclamations((current) => addExclamations(current, [message.exclamation]));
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

  useEffect(() => {
    if (failure === null) return;
    const timeout = window.setTimeout(() => setFailure(null), FAILURE_DISPLAY_MS);
    return () => window.clearTimeout(timeout);
  }, [failure]);

  const now = useNow(timer?.timerStartedAt ?? null);
  // 経過時間で毎秒描き直すので、「！」が届いたときだけ数え直し、ワードクラウドの配置を決め直させない。
  // TODO: 0件のときの見た目は Figma にないので、ワードクラウドは仮に見出しだけを出している。
  const cloudWords = useMemo(() => countWords(exclamations), [exclamations]);

  // 画面は WebSocket のメッセージで変わるので、応答は失敗を出すことにだけ使う
  async function operate(failureMessage: string, send: () => Promise<{ status: number }>) {
    setFailure(null);
    const succeeded = await send().then(
      (res) => res.status === 200,
      () => false,
    );
    if (!succeeded) setFailure(failureMessage);
  }

  // current_slide_changed が届く前にもう一度押したときは、同じ番号をもう一度送る
  function switchSlide(offset: number) {
    const slideNumber = currentSlide + offset;
    if (slideNumber < 1 || slideNumber > presentation.slides.length) return;
    return operate("スライドを切り替えられませんでした", () =>
      presenter["current-slide"].$put({ param, json: { slideNumber } }),
    );
  }

  // 発表画面のウィンドウで押したキーでも、この画面のキーと同じように切り替える
  useSlideKeyListener(presentation.joinCode, (direction) => {
    void switchSlide(direction === "previous" ? -1 : 1);
  });

  function openDisplay() {
    if (openDisplayWindow(location.origin + screenPath(presentation.joinCode))) onDisplayOpen();
  }

  // 取得の失敗と発表画面を開けなかったことは消えるまで出し続けるので、その間に起きた操作の失敗を先に出す
  const notice =
    failure ??
    (loadFailed ? "最新の状態を取得できませんでした。ページを再読み込みしてください" : null) ??
    (displayOpenFailed
      ? "発表画面を開けませんでした。メニューの「発表画面を開く」から開いてください"
      : null);

  return (
    <>
      <PresenterToolScreen
        slides={presentation.slides}
        currentSlide={currentSlide}
        exclamations={recentExclamations(
          exclamations,
          currentSlide,
          // 一覧の応答の timeOrigin は使わない。この画面は、経過時間が動いていない間の「！」をすべて「開始前」と出す
          timer?.timerStartedAt ?? null,
        )}
        elapsedTime={timer === null ? undefined : elapsedTime(timer.timerStartedAt, now)}
        wordCloud={<WordCloud words={cloudWords} />}
        joinUrl={location.origin + joinPath(presentation.joinCode)}
        onPreviousSlide={() => switchSlide(-1)}
        onNextSlide={() => switchSlide(1)}
        onOpenDisplay={openDisplay}
        onStartTimer={() =>
          operate("計測を開始できませんでした", () => presenter.timer.start.$post({ param }))
        }
        onResetTimer={() =>
          operate("発表をやり直せませんでした", () => presenter.timer.reset.$post({ param }))
        }
        onEnd={() => operate("発表を終了できませんでした", () => presenter.end.$post({ param }))}
      />
      <ConnectionLostNotice status={status} />
      {/* TODO(#179): 失敗したことの表示はデザインにないので、仮の見た目にしている */}
      {notice !== null && (
        <output className="fixed top-12 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-light-text px-4 py-2 text-sm text-light-bg">
          {notice}
        </output>
      )}
    </>
  );
}
