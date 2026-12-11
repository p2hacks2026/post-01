export type NoticeEntry = {
  id: string;
  // 出し直すたびに大きくなる番号
  order: number;
  hidesOthers: boolean;
  ending: boolean;
};

// ほかを隠す知らせがあればその中から、なければすべての中から、最後に出した知らせを選ぶ
function frontNotice(entries: readonly NoticeEntry[]): NoticeEntry | undefined {
  const candidates = entries.some((entry) => entry.hidesOthers)
    ? entries.filter((entry) => entry.hidesOthers)
    : entries;
  let front: NoticeEntry | undefined;
  for (const entry of candidates) {
    if (front === undefined || entry.order > front.order) front = entry;
  }
  return front;
}

// 見せるのは前に出ている1つだけ。それが消える途中なら、消える動きと一緒に次の知らせも見せる
export function visibleNoticeIds(entries: readonly NoticeEntry[]): ReadonlySet<string> {
  const front = frontNotice(entries);
  if (front === undefined) return new Set();
  if (!front.ending) return new Set([front.id]);
  const next = frontNotice(entries.filter((entry) => !entry.ending));
  return new Set(next === undefined ? [front.id] : [front.id, next.id]);
}
