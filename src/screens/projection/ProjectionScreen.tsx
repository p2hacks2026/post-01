import type { Exclamation, ExclamationPosition } from "@shared/exclamation";
import { getExclamationKind } from "@shared/exclamation-kinds";
import { useEffect, useEffectEvent, useState } from "react";
import { type SlideDirection, slideStepOf } from "../../features/display-window/slide-keys";
import { animationDurationMs } from "../../features/exclamation/kind-animations";
import { KindAnimation } from "../../features/exclamation/KindAnimation";
import {
  NAME_FONT_SIZE,
  NAME_LINE_HEIGHT,
  animationBox,
  dotPosition,
  inSlide,
  nameBottom,
} from "./exclamation-placement";
import { JoinInvitation } from "./JoinInvitation";
import "./projection.css";

type ProjectedExclamation = Pick<Exclamation, "id" | "kind"> & {
  position: ExclamationPosition;
  expiresAt?: number;
};

type ProjectionScreenProps =
  | { state: "preparing"; joinUrl: string; joinCode: string }
  | { state: "presenting"; imageUrl: string; exclamations: readonly ProjectedExclamation[] }
  | { state: "ended" };

function enterFullscreen() {
  if (document.fullscreenElement) return;
  void document.documentElement.requestFullscreen?.().catch(() => {
    // 全画面が許可されていない埋め込み先でも、投影を続ける。
  });
}

export function ProjectionScreen({
  onSlideKey,
  ...props
}: ProjectionScreenProps & { onSlideKey: (direction: SlideDirection) => void }) {
  const sendSlideKey = useEffectEvent(onSlideKey);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const direction = slideStepOf(event, "projection");
      if (direction !== null) {
        sendSlideKey(direction);
        // Space と Enter によるボタンの作動と、埋め込み先のスライド操作を防ぐ
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      switch (event.key.toLowerCase()) {
        case "f":
          if (!event.repeat) enterFullscreen();
          break;
        case "escape":
          if (!document.fullscreenElement) return;
          void document.exitFullscreen();
          break;
        default:
          return;
      }
      event.preventDefault();
      event.stopPropagation();
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-black text-white">
      <SlideTransition view={props} />
      <button
        type="button"
        aria-label="全画面にする"
        aria-keyshortcuts="F"
        onClick={enterFullscreen}
        className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
      />
    </main>
  );
}

function viewKey(view: ProjectionScreenProps) {
  return view.state === "presenting" ? `${view.state}:${view.imageUrl}` : view.state;
}

function SlideTransition({ view }: { view: ProjectionScreenProps }) {
  const [shown, setShown] = useState(view);
  const targetKey = viewKey(view);
  const shownKey = viewKey(shown);
  const targetImage = view.state === "presenting" ? view.imageUrl : undefined;

  if (shownKey === targetKey && shown !== view) setShown(view);
  const showTarget = useEffectEvent(() => setShown(view));
  useEffect(() => {
    if (shownKey === targetKey) return;
    let cancelled = false;
    const show = () => {
      if (!cancelled) showTarget();
    };
    if (targetImage) {
      const image = new Image();
      image.src = targetImage;
      // 次の画像を描けるまで前の画像を保つ。取得失敗時は新しい画像の代替テキストを出す。
      void image.decode().then(show, show);
    } else {
      show();
    }
    return () => {
      cancelled = true;
    };
  }, [targetKey, shownKey, targetImage]);

  return (
    <div key={shownKey} className="absolute inset-0 grid place-items-center bg-black">
      {shown.state === "preparing" ? (
        <JoinInvitation joinUrl={shown.joinUrl} joinCode={shown.joinCode} />
      ) : shown.state === "ended" ? (
        <EndedNotice />
      ) : (
        <ProjectedSlide imageUrl={shown.imageUrl} exclamations={shown.exclamations} />
      )}
    </div>
  );
}

function EndedNotice() {
  return (
    <div className="px-[calc(32*var(--u))] text-center [--u:min(100vw/1440,100dvh/900)]">
      <h1 className="text-[calc(48*var(--u))] leading-[normal] font-bold text-dark-text antialiased">
        発表は終了しました
      </h1>
    </div>
  );
}

// 端に近いときだけ、名前を画像の内側に寄せる（% は名前、cqw は画像に重ねたコンテナーの幅）
function shiftIntoSlide(percent: number) {
  return `clamp(${-percent}cqw, -50%, calc(${100 - percent}cqw - 100%))`;
}

function ProjectedSlide({
  imageUrl,
  exclamations,
}: {
  imageUrl: string;
  exclamations: readonly ProjectedExclamation[];
}) {
  const [ratio, setRatio] = useState<number | null>(null);
  return (
    <div
      className="relative max-w-full overflow-hidden"
      style={{ width: ratio === null ? undefined : `min(100%, ${ratio * 100}dvh)` }}
    >
      <img
        src={imageUrl}
        alt="発表スライド"
        className="block max-h-dvh w-full object-contain"
        onLoad={({ currentTarget }) =>
          setRatio(currentTarget.naturalWidth / currentTarget.naturalHeight)
        }
      />
      {ratio !== null && (
        <div className="[container-type:size] absolute inset-0">
          {exclamations.map((item) => (
            <ExclamationMark key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

function ExclamationMark({ item }: { item: ProjectedExclamation }) {
  const { kind, position, expiresAt } = item;
  const duration = animationDurationMs(kind);
  // 画像の読み込みを待った場合も、受信時刻から数えてアニメーションの長さで消える。expiresAt がないときはくり返す
  const [elapsed] = useState(() =>
    expiresAt === undefined ? undefined : Math.max(0, performance.now() - (expiresAt - duration)),
  );
  const { name, color } = getExclamationKind(kind);
  const box = animationBox(kind);
  return (
    <div className="absolute size-0" style={dotPosition(position)}>
      <KindAnimation
        kind={kind}
        startAtMs={elapsed}
        loop={elapsed === undefined}
        style={{
          position: "absolute",
          left: inSlide(box.left),
          top: inSlide(box.top),
          width: inSlide(box.width),
          height: inSlide(box.height),
        }}
      />
      <span
        className="absolute font-bold whitespace-nowrap"
        style={{
          color,
          fontSize: inSlide(NAME_FONT_SIZE),
          lineHeight: inSlide(NAME_LINE_HEIGHT),
          bottom: inSlide(nameBottom(kind)),
          left: 0,
          translate: shiftIntoSlide(position.x * 100),
          animation:
            elapsed === undefined
              ? undefined
              : `projection-name ${duration}ms linear ${-elapsed}ms both`,
        }}
      >
        {name}
      </span>
    </div>
  );
}
