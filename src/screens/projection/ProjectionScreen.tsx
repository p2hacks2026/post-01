import type { Exclamation } from "@shared/exclamation";
import { getExclamationKind } from "@shared/exclamation-kinds";
import { useEffect, useEffectEvent, useState } from "react";
import { type SlideDirection, slideDirectionOf } from "../../features/display-window/slide-keys";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import {
  CHARACTER_SIZE,
  DOT_SIZE,
  GAP,
  NAME_FONT_SIZE,
  NAME_LINE_HEIGHT,
  inSlide,
  placeExclamation,
} from "./exclamation-placement";
import { JoinInvitation } from "./JoinInvitation";
import { DISPLAY_DURATION_MS } from "./projection-state";
import "./projection.css";

type ProjectedExclamation = Pick<Exclamation, "id" | "kind" | "position"> & { expiresAt?: number };

type ProjectionScreenProps =
  | { state: "preparing"; joinOrigin: string; joinCode: string }
  | { state: "presenting"; imageUrl: string; exclamations: readonly ProjectedExclamation[] }
  | { state: "ended"; imageUrl: string };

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
      const direction = slideDirectionOf(event);
      if (direction !== null) {
        sendSlideKey(direction);
        // Space によるボタンの作動と、埋め込み先のスライド操作を防ぐ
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
  return view.state === "preparing" ? view.state : `${view.state}:${view.imageUrl}`;
}

function SlideTransition({ view }: { view: ProjectionScreenProps }) {
  const [front, setFront] = useState(view);
  const [back, setBack] = useState<ProjectionScreenProps | null>(null);
  const targetKey = viewKey(view);
  const frontKey = viewKey(front);
  const targetImage = view.state === "preparing" ? undefined : view.imageUrl;

  // 切り替える直前の「！」も画像と一緒に薄くなるよう、表示中の内容を保持する。
  if (frontKey === targetKey && front !== view) setFront(view);
  const beginFade = useEffectEvent(() => {
    setBack(front);
    setFront(view);
  });
  useEffect(() => {
    if (frontKey === targetKey || back !== null) return;
    let cancelled = false;
    const show = () => {
      if (!cancelled) beginFade();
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
  }, [targetKey, frontKey, targetImage, back]);

  // 背景を含む次の画面を重ね、不透明度を0から1にすることで前後の画面を混ぜる。
  const endingOnSameSlide =
    back?.state === "presenting" && front.state === "ended" && back.imageUrl === front.imageUrl;
  return (back ? [back, front] : [front]).map((layer) => {
    const fadingIn = back !== null && layer === front;
    return (
      <div
        key={viewKey(layer)}
        aria-hidden={layer !== front}
        className={`absolute inset-0 grid place-items-center bg-black ${fadingIn ? "projection-crossfade" : ""}`}
        style={fadingIn ? { animationDuration: endingOnSameSlide ? "300ms" : "200ms" } : undefined}
        onAnimationEnd={(event) => {
          if (fadingIn && event.target === event.currentTarget) setBack(null);
        }}
      >
        {layer.state === "preparing" ? (
          <JoinInvitation joinOrigin={layer.joinOrigin} joinCode={layer.joinCode} />
        ) : (
          <ProjectedSlide
            imageUrl={layer.imageUrl}
            exclamations={layer.state === "presenting" ? layer.exclamations : []}
          />
        )}
      </div>
    );
  });
}

// 端に近いときだけ、キャラクターと名前を画像の内側に寄せる（% はキャラクターと名前の列、cqw は画像に重ねたコンテナーの幅）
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
            <ExclamationMark key={item.id} item={item} slideRatio={ratio} />
          ))}
        </div>
      )}
    </div>
  );
}

function ExclamationMark({ item, slideRatio }: { item: ProjectedExclamation; slideRatio: number }) {
  const { kind, position, expiresAt } = item;
  // 画像の読み込みを待った場合も、受信時刻から数えて3秒で消える。
  const [delay] = useState(() =>
    expiresAt === undefined
      ? undefined
      : Math.min(0, expiresAt - DISPLAY_DURATION_MS - performance.now()),
  );
  const { name, color } = getExclamationKind(kind);
  const { dot, below } = placeExclamation(position, slideRatio);
  return (
    <div
      className="absolute size-0"
      style={{
        ...dot,
        animation:
          delay === undefined
            ? undefined
            : `projection-reaction ${DISPLAY_DURATION_MS}ms linear ${delay}ms both`,
      }}
    >
      <span
        aria-hidden="true"
        className="absolute -translate-1/2 rounded-full"
        style={{ width: inSlide(DOT_SIZE), height: inSlide(DOT_SIZE), backgroundColor: color }}
      />
      <div
        className={`absolute flex w-max items-center ${below ? "flex-col-reverse" : "flex-col"}`}
        style={{
          gap: inSlide(GAP),
          [below ? "top" : "bottom"]: inSlide(DOT_SIZE / 2 + GAP),
          left: 0,
          translate: shiftIntoSlide(position.x * 100),
        }}
      >
        <span
          className="font-bold whitespace-nowrap"
          style={{
            color,
            fontSize: inSlide(NAME_FONT_SIZE),
            lineHeight: inSlide(NAME_LINE_HEIGHT),
          }}
        >
          {name}
        </span>
        <img
          src={EXCLAMATION_KIND_ICONS[kind]}
          alt=""
          style={{ width: inSlide(CHARACTER_SIZE), height: inSlide(CHARACTER_SIZE) }}
        />
      </div>
    </div>
  );
}
