// ExclamationMarker のクラスの寸法と合わせる。点の中心から、アイコンの箱の上端までが 78px（箱 60、間 12、点の半分 6）、
// 吹き出しと入力欄の近い側の端までが 50px（箱の半分 30、間 20）
const ICON_TOP_FROM_DOT = 78;
const PANEL_FROM_DOT = 50;

export type MarkerPlacement = {
  // 点の上にアイコンを出すと画面の上端からはみ出すときは、点の下に出す
  iconBelow: boolean;
  // 吹き出しと入力欄をアイコンの右に出すと画面の右端からはみ出すときは、左に出す。
  // 左もはみ出すとき（狭い画面）は、はみ出しが少ない側に出す
  panelLeft: boolean;
};

// dot は点の中心の、画面の左上からの座標
export function placeMarker(
  dot: { x: number; y: number },
  panelWidth: number,
  viewportWidth: number,
): MarkerPlacement {
  const rightOverflow = dot.x + PANEL_FROM_DOT + panelWidth - viewportWidth;
  return {
    iconBelow: dot.y < ICON_TOP_FROM_DOT,
    panelLeft: rightOverflow > 0 && dot.x - PANEL_FROM_DOT - panelWidth > -rightOverflow,
  };
}
