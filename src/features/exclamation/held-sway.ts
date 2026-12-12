import type { ExclamationKindId } from "@shared/exclamation-kinds";

// キャラクターの胴と点を切り分ける高さ。JSON の画面の座標で、胴の下端と点の上端の間にある
export const ANIMATION_BODY_CUT_Y = 356;
// 揺れの軸にする胴の付け根。JSON の画面の座標
export const ANIMATION_BODY_PIVOT = { x: 200, y: 345 };
// 炎の付け根と、目の位置。JSON の画面の座標
export const ANIMATION_FLAME_PIVOT = { x: 201, y: 112 };
export const ANIMATION_EYES = { x: 201.5, y: 195 };

type Sway = {
  // 揺れを始めるときに1回だけ動かす
  intro?: { keyframes: Keyframe[]; durationMs: number; easing: string };
  keyframes: Keyframe[];
  durationMs: number;
  easing: string;
};

const k = (offset: number, transform: string): Keyframe => ({ offset, transform });

const BOUNCE = [
  k(0, "translateY(0) scale(1.06,.92)"),
  k(0.15, "translateY(0) scale(.97,1.05)"),
  k(0.5, "translateY(-10px) scale(.98,1.03)"),
  k(0.85, "translateY(0) scale(1,1)"),
  k(1, "translateY(0) scale(1.06,.92)"),
];

// 種類ごとの揺れ方。2026-12-12 にチームで見比べて決めた
export const HELD_SWAYS: Record<ExclamationKindId, Sway> = {
  // 一度だけ大きくびくっとして、あとは小さく震える
  wa: {
    intro: {
      durationMs: 800,
      easing: "ease-out",
      keyframes: [
        k(0, "none"),
        k(0.14, "translateY(-13px) scale(1.07,1.08)"),
        k(0.3, "translateY(0) scale(.95,1.05)"),
        k(0.44, "rotate(-6deg)"),
        k(0.58, "rotate(5deg)"),
        k(0.72, "rotate(-3deg)"),
        k(0.86, "rotate(2deg)"),
        k(1, "none"),
      ],
    },
    durationMs: 220,
    easing: "linear",
    keyframes: [
      k(0, "rotate(0)"),
      k(0.25, "rotate(-1deg)"),
      k(0.75, "rotate(1deg)"),
      k(1, "rotate(0)"),
    ],
  },
  // 跳ねる。炎は着地のたびに燃え上がる
  atsui: { durationMs: 620, easing: "ease-in-out", keyframes: BOUNCE },
  // 跳ねながら左右に傾く
  omoshiroi: {
    durationMs: 1000,
    easing: "ease-in-out",
    keyframes: [
      k(0, "none"),
      k(0.25, "translateY(-8px) rotate(-7deg)"),
      k(0.5, "none"),
      k(0.75, "translateY(-8px) rotate(7deg)"),
      k(1, "none"),
    ],
  },
  // 2回うなずいて、間をおく
  naruhodo: {
    durationMs: 1700,
    easing: "ease-in-out",
    keyframes: [
      k(0, "none"),
      k(0.12, "translateY(4px) scale(1.03,.9)"),
      k(0.24, "none"),
      k(0.36, "translateY(4px) scale(1.03,.9)"),
      k(0.48, "none"),
      k(1, "none"),
    ],
  },
  // 傾いて、しゃくりあげながら泣く
  naichau: {
    intro: {
      durationMs: 400,
      easing: "ease-in-out",
      keyframes: [k(0, "none"), k(1, "rotate(7deg)")],
    },
    durationMs: 900,
    easing: "ease-out",
    keyframes: [
      k(0, "rotate(7deg)"),
      k(0.12, "rotate(7deg) translateY(4px) scale(1.04,.92)"),
      k(0.3, "rotate(7deg)"),
      k(0.45, "rotate(7deg) translateY(3px) scale(1.03,.94)"),
      k(0.6, "rotate(7deg)"),
      k(1, "rotate(7deg)"),
    ],
  },
  // 前のめりに伸びて、のぞき込む
  kininaru: {
    durationMs: 2000,
    easing: "ease-in-out",
    keyframes: [
      k(0, "none"),
      k(0.4, "translateY(-5px) rotate(-6deg) scale(1.05)"),
      k(0.6, "translateY(-5px) rotate(-6deg) scale(1.05)"),
      k(1, "none"),
    ],
  },
};

// アツイ！の炎。燃えているコマ（12〜18）を往復させ、着地に合わせて縦に伸ばす
export const FLAME = {
  firstFrame: 12,
  lastFrame: 18,
  periodMs: 220,
  // 炎のレイヤーが消えかけるコマ。退場ではここで炎を消す
  goneFrame: 28,
  keyframes: [
    k(0, "scale(1.15,1.75)"),
    k(0.5, "scale(1,1.05)"),
    k(0.85, "scale(1,1)"),
    k(1, "scale(1.15,1.75)"),
  ],
  durationMs: 620,
};

// ナイチャウ！の涙。3粒を少しずつずらし、大粒にしてくり返し流す
export const TEARS = {
  count: 3,
  scale: 1.35,
  speed: 1.4,
  // 涙が目から出て落ちきるまでのコマ。25〜32コマ目で出て、3〜15コマ目で落ちる
  cycleFrames: 19,
};

// 涙1粒の、揺れ始めてから sinceMs たったときに描くコマ。まだ出ていない粒は null
export function tearFrameAt(index: number, sinceMs: number, msPerFrame: number, holdFrame: number) {
  const progressed = (sinceMs * TEARS.speed) / msPerFrame;
  const cycle = progressed - 3 - (index * TEARS.cycleFrames) / TEARS.count;
  if (cycle < 0) return index === 0 ? Math.min(25, holdFrame + progressed) : null;
  const inCycle = cycle % TEARS.cycleFrames;
  return inCycle < 7 ? 25 + inCycle : 3 + (inCycle - 7);
}

// 炎の、揺れ始めてから sinceMs たったときに描くコマ
export function flameFrameAt(sinceMs: number) {
  const phase = (1 + sinceMs / FLAME.periodMs) % 2;
  const t = phase < 1 ? phase : 2 - phase;
  return FLAME.firstFrame + (FLAME.lastFrame - FLAME.firstFrame) * t;
}

type LottieLayer = { nm: string; ty: number; hd?: boolean; shapes?: { nm: string }[] };
type LottieWithLayers = { layers: LottieLayer[] };

// 指定したレイヤーだけを描く JSON の写しを作る。親にしている空のレイヤーは残す
export function onlyLayers<T>(data: T, keep: (layer: LottieLayer) => boolean): T {
  const copy = structuredClone(data) as T & LottieWithLayers;
  for (const layer of copy.layers) if (layer.ty !== 3 && !keep(layer)) layer.hd = true;
  return copy;
}

const isTear = (name: string) => name.includes("涙");

// 種類ごとに、揺らす胴、揺らさない飾り、別に動かす飾りに JSON を分ける
// lottie-web は渡した JSON に関数を書き込むので、どの種類も写しを返す
export function splitHeldAnimation<T>(kind: ExclamationKindId, data: T) {
  if (kind === "wa") {
    return {
      body: onlyLayers(data, (layer) => layer.nm !== "驚き線"),
      still: onlyLayers(data, (layer) => layer.nm === "驚き線"),
    };
  }
  if (kind === "atsui") {
    return {
      body: onlyLayers(data, (layer) => layer.nm !== "炎"),
      flame: onlyLayers(data, (layer) => layer.nm === "炎"),
    };
  }
  if (kind === "naichau") {
    const body = structuredClone(data) as T & LottieWithLayers;
    const tears = onlyLayers(
      data,
      (layer) => layer.nm === "マスク" || layer.nm === "ナイチャウ",
    ) as T & LottieWithLayers;
    for (const layer of body.layers) {
      if (layer.nm === "ナイチャウ")
        layer.shapes = layer.shapes!.filter((shape) => !isTear(shape.nm));
    }
    for (const layer of tears.layers) {
      if (layer.nm !== "ナイチャウ") continue;
      layer.shapes = layer.shapes!.filter((shape) => isTear(shape.nm));
      // 涙のコマを往復させても顔の位置が動かないよう、完全に出現した位置に止める
      Object.assign(layer, {
        ks: { ...(layer as unknown as { ks: object }).ks, p: { a: 0, k: [201.544, 191.984, 0] } },
      });
    }
    return { body: body as T, tears: tears as T };
  }
  return { body: structuredClone(data) };
}
