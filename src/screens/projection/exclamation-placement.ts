import type { ExclamationKindId } from "@shared/exclamation-kinds";
import {
  ANIMATION_DOT_CENTER,
  ANIMATION_SQUARE_WIDTH,
  EXCLAMATION_KIND_ANIMATIONS,
} from "../../features/exclamation/kind-animations";

// 寸法はフレームの px で、フレームのスライドの短い辺は 808px。大きさはデザインの担当者と検討して決めた
const FRAME_SLIDE_SHORT_SIDE = 808;
// キャラクターの四角の幅
export const CHARACTER_SIZE = 48;
export const GAP = 8;
export const NAME_FONT_SIZE = 24;
export const NAME_LINE_HEIGHT = 27;

// フレームの px を、フレームのスライドの短い辺と画像の短い辺の比で縮める（cqmin は画像に重ねたコンテナーの短い辺）
export function inSlide(px: number) {
  return `${(px / FRAME_SLIDE_SHORT_SIDE) * 100}cqmin`;
}

// JSON の画面の座標で、名前の幅の範囲に飾りがいちばん上まで来る位置。0〜38コマ目を描いて測った
const DECORATION_TOP: Record<ExclamationKindId, number> = {
  wa: 18,
  naichau: 107,
  naruhodo: 43,
  omoshiroi: 48,
  kininaru: 107,
  atsui: 13,
};

const scale = CHARACTER_SIZE / ANIMATION_SQUARE_WIDTH;

// 点の中心を原点にした、Lottie の画面の置き場所（フレームの px）
export function animationBox(kind: ExclamationKindId) {
  const { w, h } = EXCLAMATION_KIND_ANIMATIONS[kind];
  return {
    left: -ANIMATION_DOT_CENTER.x * scale,
    top: -ANIMATION_DOT_CENTER.y * scale,
    width: w * scale,
    height: h * scale,
  };
}

// 点の中心から名前の下端までの高さ（フレームの px）。名前は飾りに重ならないように、種類ごとに飾りの上に置く
export function nameBottom(kind: ExclamationKindId) {
  return (ANIMATION_DOT_CENTER.y - DECORATION_TOP[kind]) * scale + GAP;
}

// 点は必ず置かれた位置に出す。スライドの端で切れてもよい
export function dotPosition(position: { x: number; y: number }) {
  return { left: `${position.x * 100}%`, top: `${position.y * 100}%` };
}
