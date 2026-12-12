import type { ExclamationKindId } from "@shared/exclamation-kinds";
import atsui from "./animations/atsui.json";
import kininaru from "./animations/kininaru.json";
import naichau from "./animations/naichau.json";
import naruhodo from "./animations/naruhodo.json";
import omoshiroi from "./animations/omoshiroi.json";
import wa from "./animations/wa.json";

// Lottie の JSON のうち、長さと画面の大きさを求めるのに使う項目
export type LottieAnimationData = { fr: number; ip: number; op: number; w: number; h: number };

// 値は Lottie の JSON の中身で、KindAnimation が再生する
export const EXCLAMATION_KIND_ANIMATIONS: Record<ExclamationKindId, LottieAnimationData> = {
  wa,
  naichau,
  naruhodo,
  omoshiroi,
  kininaru,
  atsui,
};

// どの JSON も同じ座標で描いてある。止まった点の中心と、四角の幅は JSON の画面の座標
export const ANIMATION_DOT_CENTER = { x: 200, y: 392.5 };
export const ANIMATION_SQUARE_WIDTH = 131;
// スライドの上の JSON で、完全に出現したキャラクターの体の中心の高さ（JSON の画面の座標）
export const ANIMATION_BODY_CENTER_Y = 225;

// キャラクターが飾りも含めて完全に出現するコマ。スライドの上の JSON をコマごとに描いて、種類ごとに決めた
export const ANIMATION_HOLD_FRAME: Record<ExclamationKindId, number> = {
  wa: 26,
  naichau: 12,
  naruhodo: 22,
  omoshiroi: 26,
  kininaru: 14,
  atsui: 15,
};

export function animationDurationMs(
  kind: ExclamationKindId,
  animations: Record<ExclamationKindId, LottieAnimationData> = EXCLAMATION_KIND_ANIMATIONS,
) {
  const { fr, ip, op } = animations[kind];
  return ((op - ip) / fr) * 1000;
}
