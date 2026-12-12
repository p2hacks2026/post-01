export type ImportProgress = {
  total: number;
  rendered: number;
  uploaded: number;
};

// 描画と送信を同じ重みで数え、両方そろうまで 100% にしない
export function importProgressPercent({ total, rendered, uploaded }: ImportProgress): number {
  if (total <= 0) return 0;
  const done = Math.min(Math.max(rendered, 0), total) + Math.min(Math.max(uploaded, 0), total);
  return Math.floor((done / (total * 2)) * 100);
}
