import { useEffect, useRef, useState } from "react";
import { useElapsedTime } from "./elapsed-time";
import { mergeExclamations, toScreenExclamations } from "./exclamations";
import {
  connectPresenter,
  type Exclamation,
  getExclamations,
  getPresenterPresentation,
  getTimer,
  joinPath,
  type PresenterPresentation,
  putCurrentSlide,
  resetTimer,
  startTimer,
} from "./mock-presenter-api";
import { PresenterToolScreen } from "./PresenterToolScreen";

export function PresenterToolScreenContainer({ presenterToken }: { presenterToken: string }) {
  // 別の発表に替わったときに、前の発表の状態を持ち越さない
  return <ConnectedPresenterToolScreen key={presenterToken} presenterToken={presenterToken} />;
}

function ConnectedPresenterToolScreen({ presenterToken }: { presenterToken: string }) {
  const [presentation, setPresentation] = useState<PresenterPresentation | null>(null);
  const [currentSlide, setCurrentSlide] = useState<number | null>(null);
  const [exclamations, setExclamations] = useState<Exclamation[]>([]);
  const [timeOrigin, setTimeOrigin] = useState<number | null>(null);
  const [timerStartedAt, setTimerStartedAt] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const elapsedTime = useElapsedTime(timerStartedAt);
  // WebSocket で現在のスライドと経過時間が届いた回数。HTTP の応答を待つ間に配信が届いたら、応答の値は古いので使わない
  const deliveryCounts = useRef({ currentSlide: 0, timer: 0 });

  useEffect(() => {
    let ignore = false;

    getPresenterPresentation(presenterToken).then((fetched) => {
      if (ignore) return;
      setPresentation(fetched);
      // 応答より先に WebSocket で届いた現在のスライドがあれば、そちらが新しい
      setCurrentSlide((current) => current ?? fetched.currentSlide);
    });

    const disconnect = connectPresenter(presenterToken, {
      // 切れている間に届いた「！」と経過時間の変化を取りこぼさないよう、つなぐたびに取り直す
      onOpen: () => {
        getExclamations(presenterToken).then((list) => {
          if (ignore) return;
          setExclamations((current) => mergeExclamations(current, list.exclamations));
          setTimeOrigin(list.timeOrigin);
        });
        const timerCount = deliveryCounts.current.timer;
        getTimer(presenterToken).then((timer) => {
          if (!ignore && deliveryCounts.current.timer === timerCount) {
            setTimerStartedAt(timer.startedAt);
          }
        });
      },
      onMessage: (message) => {
        switch (message.type) {
          case "snapshot":
          case "state_changed":
            if (message.currentSlide === null) break;
            deliveryCounts.current.currentSlide++;
            setCurrentSlide(message.currentSlide);
            break;
          case "current_slide_changed":
            deliveryCounts.current.currentSlide++;
            setCurrentSlide(message.currentSlide);
            break;
          case "exclamation_added":
            setExclamations((current) => mergeExclamations(current, [message.exclamation]));
            break;
          case "timer_changed":
            deliveryCounts.current.timer++;
            setTimerStartedAt(message.startedAt);
            break;
        }
      },
    });

    return () => {
      ignore = true;
      disconnect();
    };
  }, [presenterToken]);

  if (presentation === null || currentSlide === null) return null;

  // 失敗したときは画面を変えない。現在のスライドと経過時間は、サーバーが受け取ってから応答で替える
  async function changeSlide(slideNumber: number) {
    const count = deliveryCounts.current.currentSlide;
    try {
      const result = await putCurrentSlide(presenterToken, slideNumber);
      if (deliveryCounts.current.currentSlide === count) setCurrentSlide(result.currentSlide);
      setErrorMessage(null);
    } catch (error) {
      console.error(error);
      setErrorMessage("スライドを切り替えられませんでした");
    }
  }

  async function changeTimer(request: typeof startTimer, failedMessage: string) {
    const count = deliveryCounts.current.timer;
    try {
      const timer = await request(presenterToken);
      if (deliveryCounts.current.timer === count) setTimerStartedAt(timer.startedAt);
      setErrorMessage(null);
    } catch (error) {
      console.error(error);
      setErrorMessage(failedMessage);
    }
  }

  return (
    <PresenterToolScreen
      slides={presentation.slides}
      currentSlide={currentSlide}
      exclamations={
        timeOrigin === null ? [] : toScreenExclamations(exclamations, currentSlide, timeOrigin)
      }
      timer={elapsedTime === null ? { state: "notStarted" } : { state: "running", elapsedTime }}
      joinUrl={new URL(joinPath(presentation.joinCode), location.origin).href}
      errorMessage={errorMessage}
      onPreviousSlide={() => changeSlide(currentSlide - 1)}
      onNextSlide={() => changeSlide(currentSlide + 1)}
      onStartTimer={() => changeTimer(startTimer, "発表計測をスタートできませんでした")}
      onResetTimer={() => changeTimer(resetTimer, "経過時間をリセットできませんでした")}
    />
  );
}
