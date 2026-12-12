import type { Exclamation } from "@shared/exclamation";
import { expect, test } from "vitest";
import { buildCommentFeed, formatClockTime, type CommentFeedEntry } from "./comment-feed";

function exclamation(
  id: string,
  sentAt: number,
  slideNumber: number,
  { positioned = true, text = null }: { positioned?: boolean; text?: string | null } = {},
): Exclamation {
  return {
    id,
    slideNumber,
    position: positioned ? { x: 0.5, y: 0.5 } : null,
    kind: "wa",
    text,
    username: null,
    sentAt,
  };
}

const comment = (id: string, sentAt: number, slideNumber: number, positioned = true) =>
  exclamation(id, sentAt, slideNumber, { positioned, text: "コメント" });

const reaction = (id: string, sentAt: number, slideNumber: number) =>
  exclamation(id, sentAt, slideNumber);

const summary = (entries: CommentFeedEntry[]) =>
  entries.flatMap(({ exclamation, dividerBefore }) =>
    dividerBefore === null ? [exclamation.id] : [`スライド ${dividerBefore}`, exclamation.id],
  );

test("いちばん上のコメントの前にも区切りを出す", () => {
  expect(summary(buildCommentFeed([comment("a", 1, 1, false)]))).toEqual(["スライド 1", "a"]);
});

test("位置なしのコメントのスライドの番号が変わったら区切る", () => {
  const feed = buildCommentFeed([
    comment("a", 1, 1, false),
    comment("b", 2, 1, false),
    comment("c", 3, 2, false),
  ]);
  expect(summary(feed)).toEqual(["スライド 1", "a", "b", "スライド 2", "c"]);
});

test("発表者が前のスライドへ戻ったことは、位置なしのコメントで区切りに出る", () => {
  const feed = buildCommentFeed([comment("a", 1, 3, false), comment("b", 2, 2, false)]);
  expect(summary(feed)).toEqual(["スライド 3", "a", "スライド 2", "b"]);
});

test("位置つきのコメントの番号が大きいときは、先へ進んだものとして区切る", () => {
  const feed = buildCommentFeed([comment("a", 1, 1, false), comment("b", 2, 2)]);
  expect(summary(feed)).toEqual(["スライド 1", "a", "スライド 2", "b"]);
});

test("位置つきのコメントの番号が小さいときは区切らない", () => {
  const feed = buildCommentFeed([comment("a", 1, 3, false), comment("b", 2, 1)]);
  expect(summary(feed)).toEqual(["スライド 3", "a", "b"]);
});

test("リアクションは一覧に出さないが、番号が大きければ次のコメントの前で区切る", () => {
  const feed = buildCommentFeed([
    comment("a", 1, 1),
    reaction("r1", 2, 2),
    reaction("r2", 3, 3),
    comment("b", 4, 3),
  ]);
  expect(summary(feed)).toEqual(["スライド 1", "a", "スライド 3", "b"]);
});

test("コメントのないスライドには区切りを出さない", () => {
  const feed = buildCommentFeed([comment("a", 1, 1), reaction("r", 2, 2)]);
  expect(summary(feed)).toEqual(["スライド 1", "a"]);
});

test("別のスライドのリアクションを挟んでも、直前と同じスライドのコメントなら区切らない", () => {
  const feed = buildCommentFeed([
    comment("a", 1, 1),
    reaction("r", 2, 2),
    comment("b", 3, 1, false),
  ]);
  expect(summary(feed)).toEqual(["スライド 1", "a", "b"]);
});

test("届いた順ではなく、送った時刻の順に並べる", () => {
  const feed = buildCommentFeed([comment("late", 5, 1, false), comment("early", 1, 1, false)]);
  expect(summary(feed)).toEqual(["スライド 1", "early", "late"]);
});

test("時計の時刻を、時は0で埋めずに分は2桁で出す", () => {
  expect(formatClockTime(new Date(2026, 11, 12, 9, 5).getTime())).toBe("9:05");
  expect(formatClockTime(new Date(2026, 11, 12, 10, 23, 59).getTime())).toBe("10:23");
  expect(formatClockTime(new Date(2026, 11, 12, 0, 0).getTime())).toBe("0:00");
});

test("前のスライドに置いた位置つきコメントにだけ「スライド N」タグを付け、位置なしと現在スライドには付けない", () => {
  const feed = buildCommentFeed([
    comment("c1", 1, 1, false),
    comment("c2", 2, 2, true),
    reaction("r3", 3, 3),
    comment("past-positioned", 4, 2, true),
    comment("current-positioned", 5, 3, true),
    comment("positionless-on-back", 6, 2, false),
  ]);

  expect(
    feed.map(({ exclamation, dividerBefore, slideTag }) => ({
      id: exclamation.id,
      dividerBefore,
      slideTag,
    })),
  ).toEqual([
    { id: "c1", dividerBefore: 1, slideTag: null },
    { id: "c2", dividerBefore: 2, slideTag: null },
    { id: "past-positioned", dividerBefore: 3, slideTag: "スライド 2" },
    { id: "current-positioned", dividerBefore: null, slideTag: null },
    { id: "positionless-on-back", dividerBefore: 2, slideTag: null },
  ]);
});
