import { expect, test } from "vitest";
import { type NoticeEntry, visibleNoticeIds } from "./notice-visibility";

function entry(id: string, order: number, options: Partial<NoticeEntry> = {}): NoticeEntry {
  return { id, order, hidesOthers: false, ending: false, ...options };
}

test("知らせがなければ何も見せない", () => {
  expect(visibleNoticeIds([])).toEqual(new Set());
});

test("最後に出した知らせだけを見せる", () => {
  expect(visibleNoticeIds([entry("取得の失敗", 1), entry("操作の失敗", 2)])).toEqual(
    new Set(["操作の失敗"]),
  );
});

test("出し直した知らせは、あとから出した知らせより前に出る", () => {
  expect(visibleNoticeIds([entry("コピーの失敗", 3), entry("操作の失敗", 2)])).toEqual(
    new Set(["コピーの失敗"]),
  );
});

test("ほかを隠す知らせは、あとから出した知らせより前に出る", () => {
  expect(
    visibleNoticeIds([entry("接続が切れた", 1, { hidesOthers: true }), entry("操作の失敗", 2)]),
  ).toEqual(new Set(["接続が切れた"]));
});

test("前に出ていた知らせが消える途中なら、次の知らせも見せる", () => {
  expect(
    visibleNoticeIds([entry("取得の失敗", 1), entry("操作の失敗", 2, { ending: true })]),
  ).toEqual(new Set(["操作の失敗", "取得の失敗"]));
});

test("後ろに隠れていた知らせが消える途中なら、見せない", () => {
  expect(
    visibleNoticeIds([entry("操作の失敗", 1, { ending: true }), entry("取得の失敗", 2)]),
  ).toEqual(new Set(["取得の失敗"]));
});

test("ほかを隠す知らせが消える途中なら、後ろに隠れていた知らせも見せる", () => {
  expect(
    visibleNoticeIds([
      entry("接続が切れた", 1, { hidesOthers: true, ending: true }),
      entry("操作の失敗", 2),
    ]),
  ).toEqual(new Set(["接続が切れた", "操作の失敗"]));
});

test("最後の知らせが消える途中なら、それだけを見せる", () => {
  expect(visibleNoticeIds([entry("操作の失敗", 1, { ending: true })])).toEqual(
    new Set(["操作の失敗"]),
  );
});
