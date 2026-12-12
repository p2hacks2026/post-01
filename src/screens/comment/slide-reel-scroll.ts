import { clampSlideNumber } from "./slide-follow";

// すべてのスライドは等間隔。停止時は進行方向にある次の中心へ送り、丸めによる 1px 以内のずれは同じ中心とする。
export function slideAtScrollEnd(top: number, step: number, direction: number, count: number) {
  const index = top / step;
  const nearest = Math.round(index);
  if (Math.abs(top - nearest * step) <= 1) return clampSlideNumber(nearest + 1, count);
  return clampSlideNumber((direction > 0 ? Math.ceil(index) : Math.floor(index)) + 1, count);
}
