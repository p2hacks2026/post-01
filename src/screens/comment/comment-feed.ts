import { hasPosition, type Exclamation } from "@shared/exclamation";

// dividerBefore は、このコメントの前に出す区切りのスライドの番号
// slideTag は、前のスライドに置いた位置つきコメントにだけ付く「スライド N」
export type CommentFeedEntry = {
  exclamation: Exclamation & { text: string };
  dividerBefore: number | null;
  slideTag: number | null;
};

function isComment(exclamation: Exclamation): exclamation is Exclamation & { text: string } {
  return exclamation.text !== null;
}

// 区切りの決め方は Issue #320 のコメントにある
// 時間の順に見て、位置なしのコメントの番号か、それより大きい位置つきの「！」の番号を、発表者が出しているスライドとして追う
export function buildCommentFeed(exclamations: readonly Exclamation[]): CommentFeedEntry[] {
  const entries: CommentFeedEntry[] = [];
  let presenterSlide: number | null = null;
  let lastDivider: number | null = null;
  for (const exclamation of exclamations.toSorted((a, b) => a.sentAt - b.sentAt)) {
    const moved = hasPosition(exclamation)
      ? presenterSlide === null || exclamation.slideNumber > presenterSlide
      : exclamation.slideNumber !== presenterSlide;
    if (moved) presenterSlide = exclamation.slideNumber;
    if (!isComment(exclamation)) continue;
    // 直前の区切りと同じスライドなら、間に別のスライドのリアクションがあっても区切らない
    const divider: number | null = presenterSlide === lastDivider ? null : presenterSlide;
    entries.push({
      exclamation,
      dividerBefore: divider,
      slideTag:
        hasPosition(exclamation) &&
        presenterSlide !== null &&
        exclamation.slideNumber < presenterSlide
          ? exclamation.slideNumber
          : null,
    });
    if (divider !== null) lastDivider = divider;
  }
  return entries;
}

// 時計の時刻で出し、時は0で埋めない（9:05）
export function formatClockTime(sentAt: number): string {
  const date = new Date(sentAt);
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
}
