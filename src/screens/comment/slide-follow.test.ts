import { expect, test } from "vitest";
import {
  clampSlideNumber,
  visibleSlideCount,
  createSlideFollowState,
  onPresenterSlideChanged,
  returnToLatest,
  selectViewingSlide,
} from "./slide-follow";

test("最初のスライドを表示し、入力欄が空なら発表者の前進と後退を追う", () => {
  const initial = createSlideFollowState(null);
  const first = onPresenterSlideChanged(initial, 2, 4, false);
  const next = onPresenterSlideChanged(first, 4, 4, false);
  expect(next).toEqual({ presenterSlide: 4, viewingSlide: 4, hasUpdate: false });
  expect(onPresenterSlideChanged(next, 2, 4, false)).toEqual(first);
});

test("過去に戻ったあと、発表者が切り替えて初めて更新を示し、現在に戻ると追従を再開する", () => {
  const past = selectViewingSlide(createSlideFollowState(3), 1);
  expect(past.hasUpdate).toBe(false);
  const updated = onPresenterSlideChanged(past, 4, 5, false);
  expect(updated).toEqual({ presenterSlide: 4, viewingSlide: 1, hasUpdate: true });
  expect(selectViewingSlide(updated, 2).hasUpdate).toBe(true);
  expect(selectViewingSlide(updated, 4)).toEqual(returnToLatest(updated));
  expect(onPresenterSlideChanged(returnToLatest(updated), 3, 5, false)).toEqual(
    createSlideFollowState(3),
  );
  expect(onPresenterSlideChanged(updated, 1, 5, false)).toEqual(createSlideFollowState(1));
});

test("入力中に発表者が進んでもその場に残り、入力を空にしても自動では戻らない", () => {
  const held = onPresenterSlideChanged(createSlideFollowState(3), 4, 5, true);
  expect(held).toEqual({ presenterSlide: 4, viewingSlide: 3, hasUpdate: true });
  expect(onPresenterSlideChanged(held, 5, 5, false).viewingSlide).toBe(3);
  expect(returnToLatest(held)).toEqual(createSlideFollowState(4));
});

test("PDF の枚数が減ったとき、表示中のスライドを範囲内に戻す", () => {
  const past = selectViewingSlide(createSlideFollowState(2), 5);
  expect(onPresenterSlideChanged(past, 2, 3, false).viewingSlide).toBe(3);
  expect(onPresenterSlideChanged(past, null, 0, false)).toEqual(createSlideFollowState(null));
  expect(clampSlideNumber(0, 3)).toBe(1);
  expect(clampSlideNumber(4, 3)).toBe(3);
});

test("表示枚数は出した最大番号を保ち、未開始と PDF の総枚数を扱う", () => {
  expect(visibleSlideCount(0, null, 5)).toBe(0);
  expect(visibleSlideCount(3, 5, 5)).toBe(5);
  expect(visibleSlideCount(5, 3, 5)).toBe(5);
  expect(visibleSlideCount(5, 3, 2)).toBe(2);
  expect(visibleSlideCount(5, 3, 0)).toBe(0);
});
