import type { ExclamationKindId } from "@shared/exclamation-kinds";
import lottie, { type AnimationItem } from "lottie-web/build/player/lottie_light";
import { type CSSProperties, useEffect, useRef } from "react";
import { heldAnimationDurationMs, heldFrameAt, heldSwayWindowMs } from "./held-playback";
import {
  ANIMATION_BODY_CUT_Y,
  ANIMATION_BODY_PIVOT,
  ANIMATION_EYES,
  ANIMATION_FLAME_PIVOT,
  FLAME,
  HELD_SWAYS,
  TEARS,
  flameFrameAt,
  splitHeldAnimation,
  tearFrameAt,
} from "./held-sway";
import { EXCLAMATION_KIND_ANIMATIONS } from "./kind-animations";

// 揺れを止めて、止めたコマの姿に戻す時間
const RETURN_MS = 200;

// スライドの上の JSON を、完全に出現したコマで holdMs たつまで種類ごとに揺らしてから最後まで再生する。
// 点は置かれた位置から動かさず、胴と飾りだけを揺らす
export function HeldKindAnimation({
  kind,
  holdMs,
  style,
}: {
  kind: ExclamationKindId;
  holdMs: number;
  style: CSSProperties & { width: number; height: number };
}) {
  const root = useRef<HTMLDivElement>(null);
  const { width, height } = style;

  useEffect(() => {
    const container = root.current;
    if (!container) return;
    const data = EXCLAMATION_KIND_ANIMATIONS[kind];
    const scale = width / data.w;
    const cut = ANIMATION_BODY_CUT_Y * scale;
    const parts = splitHeldAnimation(kind, data);
    const layers: HTMLDivElement[] = [];
    const layer = (parent: HTMLElement, css: Partial<CSSStyleDeclaration>) => {
      const element = document.createElement("div");
      Object.assign(element.style, { position: "absolute", inset: "0" }, css);
      parent.appendChild(element);
      layers.push(element);
      return element;
    };
    const load = (element: HTMLElement, animationData: unknown) =>
      lottie.loadAnimation({
        container: element,
        renderer: "svg",
        loop: false,
        autoplay: false,
        animationData,
      });

    // 点は胴と切り離して、置かれた位置に残す
    const dot = load(layer(container, { clipPath: `inset(${cut}px 0 0 0)` }), parts.body);
    const still = "still" in parts ? load(layer(container, {}), parts.still) : null;
    const host = layer(container, {
      clipPath: `inset(-80px -80px ${height - cut}px -80px)`,
      transformOrigin: `${ANIMATION_BODY_PIVOT.x * scale}px ${ANIMATION_BODY_PIVOT.y * scale}px`,
    });
    const body = load(layer(host, {}), parts.body);
    const flameHost =
      "flame" in parts
        ? layer(host, {
            transformOrigin: `${ANIMATION_FLAME_PIVOT.x * scale}px ${ANIMATION_FLAME_PIVOT.y * scale}px`,
          })
        : null;
    const flameElement = flameHost ? layer(flameHost, {}) : null;
    const flame = flameElement && "flame" in parts ? load(flameElement, parts.flame) : null;
    const tearHost =
      "tears" in parts
        ? layer(host, {
            transformOrigin: `${ANIMATION_EYES.x * scale}px ${ANIMATION_EYES.y * scale}px`,
            transform: `scale(${TEARS.scale})`,
          })
        : null;
    const tears: { item: AnimationItem; element: HTMLDivElement }[] =
      tearHost && "tears" in parts
        ? Array.from({ length: TEARS.count }, () => {
            const element = layer(tearHost, {});
            return { item: load(element, parts.tears), element };
          })
        : [];

    const sway = HELD_SWAYS[kind];
    const swayWindow = heldSwayWindowMs(kind, holdMs);
    const duration = heldAnimationDurationMs(kind, holdMs);
    const msPerFrame = 1000 / data.fr;
    const startedAt = performance.now();
    let swaying = false;
    let released = false;
    let frameRequest: number | undefined;

    const startSway = () => {
      swaying = true;
      const delay = sway.intro?.durationMs ?? 0;
      if (sway.intro) {
        host.animate(sway.intro.keyframes, {
          duration: delay,
          easing: sway.intro.easing,
          fill: "forwards",
        });
      }
      host.animate(sway.keyframes, {
        duration: sway.durationMs,
        easing: sway.easing,
        iterations: Infinity,
        delay,
      });
      flameHost?.animate(FLAME.keyframes, {
        duration: FLAME.durationMs,
        easing: "ease-in-out",
        iterations: Infinity,
      });
    };
    const stopSway = () => {
      released = true;
      for (const element of [host, flameHost]) {
        if (!element) continue;
        const current = getComputedStyle(element).transform;
        for (const animation of element.getAnimations()) animation.cancel();
        if (current !== "none") {
          element.animate([{ transform: current }, { transform: "none" }], {
            duration: RETURN_MS,
            easing: "ease-out",
          });
        }
      }
      for (const tear of tears) tear.element.style.visibility = "hidden";
    };

    const draw = () => {
      const elapsed = performance.now() - startedAt;
      const frame = heldFrameAt(kind, holdMs, elapsed);
      if (!swaying && !released && elapsed >= swayWindow.startsAt) startSway();
      if (swaying && !released && elapsed >= swayWindow.endsAt) stopSway();
      for (const item of [dot, body, still]) item?.goToAndStop(frame, true);
      if (flame) {
        if (swaying && !released)
          flame.goToAndStop(flameFrameAt(elapsed - swayWindow.startsAt), true);
        else if (!released) flame.goToAndStop(Math.min(frame, FLAME.lastFrame), true);
        else
          flame.goToAndStop(
            Math.max(FLAME.lastFrame, Math.min(frame + 2, FLAME.goneFrame + 1.9)),
            true,
          );
        flameElement!.style.visibility =
          released && frame + 2 >= FLAME.goneFrame ? "hidden" : "visible";
      }
      tears.forEach((tear, index) => {
        if (released) return;
        const tearFrame = swaying
          ? tearFrameAt(index, elapsed - swayWindow.startsAt, msPerFrame, frame)
          : index === 0
            ? frame
            : null;
        tear.element.style.visibility = tearFrame === null ? "hidden" : "visible";
        if (tearFrame !== null) tear.item.goToAndStop(tearFrame, true);
      });
      frameRequest = elapsed < duration ? requestAnimationFrame(draw) : undefined;
    };
    draw();

    return () => {
      if (frameRequest !== undefined) cancelAnimationFrame(frameRequest);
      for (const item of [dot, body, still, flame, ...tears.map((tear) => tear.item)])
        item?.destroy();
      for (const element of layers) element.remove();
    };
  }, [kind, holdMs, width, height]);

  return <div ref={root} aria-hidden="true" style={style} />;
}
