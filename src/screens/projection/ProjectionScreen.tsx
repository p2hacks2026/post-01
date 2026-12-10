import type { Exclamation } from "@shared/exclamation";
import { getExclamationKind } from "@shared/exclamation-kinds";
import { useEffect, useEffectEvent, useState } from "react";
import { COMMENT_MARKER_WIDTH, CommentMarker } from "../../components/CommentMarker";
import { type SlideDirection, slideDirectionOf } from "../../features/display-window/slide-keys";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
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

// 点の中心を指定位置に合わせ、端に近いときだけ「！」の全体を画像内に収める（% は「！」、cqw と cqh は画像に重ねたコンテナーの寸法）
function offsetInSlide(percent: number, unit: "cqw" | "cqh", anchor: string) {
  return `clamp(${-percent}${unit}, ${anchor}, calc(${100 - percent}${unit} - 100%))`;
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

// 寸法は Figma のフレームの px を、フレームのスライドの短い辺（808px）と画像の短い辺の比で縮めた値
const MARKER_WIDTH = 84;
const MARKER_SCALE = MARKER_WIDTH / COMMENT_MARKER_WIDTH;
// CommentMarker の点は下の端にあり、半径は 8px
const DOT_RADIUS = 8 * MARKER_SCALE;

function ExclamationMark({ item }: { item: ProjectedExclamation }) {
  const { kind, position, expiresAt } = item;
  // 画像の読み込みを待った場合も、受信時刻から数えて3秒で消える。
  const [delay] = useState(() =>
    expiresAt === undefined
      ? undefined
      : Math.min(0, expiresAt - DISPLAY_DURATION_MS - performance.now()),
  );
  const { name, color } = getExclamationKind(kind);
  const x = position.x * 100;
  const y = position.y * 100;
  return (
    <div
      className="absolute flex w-max flex-col items-center gap-[calc(14*var(--u))] [--u:calc(100cqmin/808)]"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        translate: `${offsetInSlide(x, "cqw", "-50%")} ${offsetInSlide(y, "cqh", `calc(${DOT_RADIUS} * var(--u) - 100%)`)}`,
        animation:
          delay === undefined
            ? undefined
            : `projection-reaction ${DISPLAY_DURATION_MS}ms linear ${delay}ms both`,
      }}
    >
      <span
        className="text-[calc(26*var(--u))] leading-[calc(29/26)] font-bold whitespace-nowrap"
        style={{ color }}
      >
        {name}
      </span>
      <CommentMarker
        iconSrc={EXCLAMATION_KIND_ICONS[kind]}
        color={color}
        width={`calc(${MARKER_WIDTH} * var(--u))`}
      />
    </div>
  );
}
