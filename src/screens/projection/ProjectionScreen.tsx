import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS } from "@shared/exclamation-kinds";
import { formatJoinCode, normalizeJoinCode } from "@shared/join-code";
import { joinPath } from "@shared/paths";
import { useEffect, useEffectEvent, useState } from "react";
import type { SlideDirection } from "../../features/display-window/slide-keys";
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

// この画面は自分ではスライドを切り替えず、→、←、Space を onSlideKey で発表者ツール画面に伝える
export function ProjectionScreen({
  onSlideKey,
  ...props
}: ProjectionScreenProps & { onSlideKey: (direction: SlideDirection) => void }) {
  const sendSlideKey = useEffectEvent(onSlideKey);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      switch (event.key.toLowerCase()) {
        case "f":
          if (!event.repeat) enterFullscreen();
          break;
        case "escape":
          if (!document.fullscreenElement) return;
          void document.exitFullscreen();
          break;
        case " ":
        case "arrowleft":
        case "arrowright":
          // Space によるボタンの作動と、埋め込み先のスライド操作を防ぐ。
          // 発表者ツール画面と同じく、Shift を押しているときは切り替えない。
          if (!event.shiftKey) sendSlideKey(event.key === "ArrowLeft" ? "previous" : "next");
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
    <main className="relative h-dvh w-full overflow-hidden bg-dark-bg text-white">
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
        className={`absolute inset-0 grid place-items-center bg-dark-bg ${fadingIn ? "projection-crossfade" : ""}`}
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

function JoinInvitation({ joinOrigin, joinCode }: { joinOrigin: string; joinCode: string }) {
  // TODO: 準備中の参加リンクの見た目が決まったら合わせる。
  const code = formatJoinCode(normalizeJoinCode(joinCode) ?? joinCode);
  const url = new URL(joinPath(code), joinOrigin);
  return (
    <div className="w-full px-[5vw] text-center">
      <h1 className="mb-[3vmin] text-[clamp(1rem,3vmin,3rem)]">参加リンク</h1>
      <p className="text-[clamp(1.25rem,5vmin,5rem)] leading-tight font-bold wrap-anywhere">
        {url.origin}
        <wbr />
        <span className="whitespace-nowrap">{url.pathname}</span>
      </p>
    </div>
  );
}

// ラベルを指定位置の中央に置き、端に近いときだけ画像内に収める。
// % はラベルの寸法、cqw と cqh は画像に重ねたコンテナーの寸法を指す。
function labelOffset(percent: number, unit: "cqw" | "cqh") {
  return `clamp(${-percent}${unit}, -50%, calc(${100 - percent}${unit} - 100%))`;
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
            <ExclamationLabel key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

// TODO: スライド上の「！」の見た目が決まったら合わせる。
function ExclamationLabel({ item }: { item: ProjectedExclamation }) {
  const { kind, position, expiresAt } = item;
  // 画像の読み込みを待った場合も、受信時刻から数えて3秒で消える。
  const [delay] = useState(() =>
    expiresAt === undefined
      ? undefined
      : Math.min(0, expiresAt - DISPLAY_DURATION_MS - performance.now()),
  );
  const definition = EXCLAMATION_KINDS.find((entry) => entry.id === kind);
  if (!definition) return null;
  const x = position.x * 100;
  const y = position.y * 100;
  return (
    <span
      className="absolute w-max max-w-full rounded-full px-[0.6em] py-[0.15em] text-[clamp(0.8rem,2.4cqw,2rem)] leading-tight font-bold text-black"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        translate: `${labelOffset(x, "cqw")} ${labelOffset(y, "cqh")}`,
        backgroundColor: definition.color,
        animation:
          delay === undefined
            ? undefined
            : `projection-reaction ${DISPLAY_DURATION_MS}ms linear ${delay}ms both`,
      }}
    >
      {definition.name}
    </span>
  );
}
