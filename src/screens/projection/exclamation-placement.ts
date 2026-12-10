// 寸法は Figma のフレームの px で、フレームのスライドの短い辺は 808px
const FRAME_SLIDE_SHORT_SIDE = 808;
export const DOT_SIZE = 22;
export const CHARACTER_SIZE = 84;
export const GAP = 14;
export const NAME_FONT_SIZE = 26;
export const NAME_LINE_HEIGHT = 29;

// フレームの px を、フレームのスライドの短い辺と画像の短い辺の比で縮める（cqmin は画像に重ねたコンテナーの短い辺）
export function inSlide(px: number) {
  return `${(px / FRAME_SLIDE_SHORT_SIDE) * 100}cqmin`;
}

const REACH = DOT_SIZE / 2 + GAP + CHARACTER_SIZE + GAP + NAME_LINE_HEIGHT;

// 点は必ず置かれた位置に出し、点の上にキャラクターと名前が収まらないときだけ、それらを点の下に出す
export function placeExclamation(position: { x: number; y: number }, slideRatio: number) {
  const unitPerHeight = Math.min(slideRatio, 1) / FRAME_SLIDE_SHORT_SIDE;
  return {
    dot: { left: `${position.x * 100}%`, top: `${position.y * 100}%` },
    below: position.y < REACH * unitPerHeight,
  };
}
