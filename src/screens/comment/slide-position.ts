export type SlidePosition = { x: number; y: number };

type Rect = Pick<DOMRect, "left" | "top" | "width" | "height">;

function clampRatio(value: number) {
  return Math.min(1, Math.max(0, value));
}

// スライドの左上を (0, 0)、右下を (1, 1) とする割合にする。
// 端を押したときにサブピクセルの誤差で 0 から 1 の外に出ることがあるので、範囲に収める
export function toSlidePosition(clientX: number, clientY: number, rect: Rect): SlidePosition {
  return {
    x: clampRatio((clientX - rect.left) / rect.width),
    y: clampRatio((clientY - rect.top) / rect.height),
  };
}
