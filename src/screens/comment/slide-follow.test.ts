import type { Exclamation } from "@shared/exclamation";
import { describe, expect, test } from "vitest";
import {
  createSlideFollowState,
  maxShownSlideAfterMessage,
  nextMaxShownSlide,
  onPresenterSlideChanged,
  pastSlideTagForComment,
  returnToLatest,
  selectViewingSlide,
  shouldShowReturnToLatest,
  syncSlideRange,
  visibleSlideCount,
} from "./slide-follow";

describe("nextMaxShownSlide", () => {
  test("現在スライドが最大値より大きいとき最大値を更新する", () => {
    expect(nextMaxShownSlide(2, 4)).toBe(4);
  });

  test("発表者が前のスライドに戻したとき最大値は減らない", () => {
    expect(nextMaxShownSlide(4, 2)).toBe(4);
  });

  test("現在スライドが null のとき元の最大値を維持する", () => {
    expect(nextMaxShownSlide(3, null)).toBe(3);
    expect(nextMaxShownSlide(0, null)).toBe(0);
  });
});

describe("maxShownSlideAfterMessage", () => {
  test("current_slide_changed で最大値を更新し、戻ったときは維持する", () => {
    expect(maxShownSlideAfterMessage(2, { type: "current_slide_changed", currentSlide: 3 })).toBe(
      3,
    );
    expect(maxShownSlideAfterMessage(3, { type: "current_slide_changed", currentSlide: 1 })).toBe(
      3,
    );
  });

  test("snapshot と state_changed の currentSlide も最大値に取り込む", () => {
    expect(
      maxShownSlideAfterMessage(1, {
        type: "snapshot",
        state: "presenting",
        currentSlide: 4,
        startedAt: 1000,
      }),
    ).toBe(4);
    expect(
      maxShownSlideAfterMessage(4, {
        type: "state_changed",
        state: "presenting",
        currentSlide: 5,
        startedAt: 1000,
      }),
    ).toBe(5);
    expect(
      maxShownSlideAfterMessage(4, {
        type: "state_changed",
        state: "preparing",
        currentSlide: null,
        startedAt: null,
      }),
    ).toBe(4);
  });

  test("スライドに関係のないメッセージのとき最大値を変えない", () => {
    expect(maxShownSlideAfterMessage(3, { type: "slides_changed" })).toBe(3);
  });
});

describe("visibleSlideCount", () => {
  test("maxShownSlide と currentSlide の大きい方を並べる枚数にする", () => {
    expect(visibleSlideCount(3, 2, 10)).toBe(3);
    expect(visibleSlideCount(2, 4, 10)).toBe(4);
  });

  test("スライド総数を超えないように丸め、総数 0 のときは 0 を返す", () => {
    expect(visibleSlideCount(8, 5, 5)).toBe(5);
    expect(visibleSlideCount(3, 2, 0)).toBe(0);
    expect(visibleSlideCount(0, null, 5)).toBe(0);
  });
});

describe("createSlideFollowState", () => {
  test("発表者の現在スライドを見ている初期状態を作り、maxShownSlide も反映する", () => {
    const state = createSlideFollowState({
      presenterSlide: 2,
      maxShownSlide: 4,
      totalSlides: 6,
    });
    expect(state).toEqual({
      presenterSlide: 2,
      viewingSlide: 2,
      maxShownSlide: 4,
      hasUpdate: false,
    });
    expect(shouldShowReturnToLatest(state)).toBe(false);
  });

  test("開始前で presenterSlide が null のときは viewingSlide も null になる", () => {
    const state = createSlideFollowState({
      presenterSlide: null,
      maxShownSlide: 0,
      totalSlides: 5,
    });
    expect(state).toEqual({
      presenterSlide: null,
      viewingSlide: null,
      maxShownSlide: 0,
      hasUpdate: false,
    });
  });
});

describe("onPresenterSlideChanged", () => {
  test("現在スライドを見ていて入力欄が空のとき、前進にも後退にも自動でついていく", () => {
    const initial = createSlideFollowState({
      presenterSlide: 2,
      maxShownSlide: 2,
      totalSlides: 5,
    });

    const forward = onPresenterSlideChanged(initial, 3, 5, { hasDraftText: false });
    expect(forward).toEqual({
      presenterSlide: 3,
      viewingSlide: 3,
      maxShownSlide: 3,
      hasUpdate: false,
    });
    expect(shouldShowReturnToLatest(forward)).toBe(false);

    const backward = onPresenterSlideChanged(forward, 2, 5, { hasDraftText: false });
    expect(backward).toEqual({
      presenterSlide: 2,
      viewingSlide: 2,
      maxShownSlide: 3,
      hasUpdate: false,
    });
    expect(shouldShowReturnToLatest(backward)).toBe(false);
  });

  test("前のスライドに戻っている間に発表者が切り替えたとき、ついていかず hasUpdate が true になる", () => {
    const initial = createSlideFollowState({
      presenterSlide: 3,
      maxShownSlide: 3,
      totalSlides: 5,
    });
    const scrolledBack = selectViewingSlide(initial, 2, 5);
    expect(scrolledBack.hasUpdate).toBe(false);
    expect(shouldShowReturnToLatest(scrolledBack)).toBe(true);

    const switched = onPresenterSlideChanged(scrolledBack, 4, 5, { hasDraftText: false });
    expect(switched).toEqual({
      presenterSlide: 4,
      viewingSlide: 2,
      maxShownSlide: 4,
      hasUpdate: true,
    });
    expect(shouldShowReturnToLatest(switched)).toBe(true);
  });

  test("入力欄に文字がある間に発表者が切り替えたとき、ついていかず hasUpdate が true になる", () => {
    const initial = createSlideFollowState({
      presenterSlide: 2,
      maxShownSlide: 2,
      totalSlides: 5,
    });

    const switched = onPresenterSlideChanged(initial, 3, 5, { hasDraftText: true });
    expect(switched).toEqual({
      presenterSlide: 3,
      viewingSlide: 2,
      maxShownSlide: 3,
      hasUpdate: true,
    });
    expect(shouldShowReturnToLatest(switched)).toBe(true);

    // 入力欄が空になったあとも、次の切り替えが来ても自動で最新スライドには戻さない
    const switchedAgain = onPresenterSlideChanged(switched, 4, 5, { hasDraftText: false });
    expect(switchedAgain).toEqual({
      presenterSlide: 4,
      viewingSlide: 2,
      maxShownSlide: 4,
      hasUpdate: true,
    });
  });

  test("発表者が切り替えた先がたまたまいま見ているスライドと一致したとき、hasUpdate は false になりボタンも消える", () => {
    const initial = createSlideFollowState({
      presenterSlide: 3,
      maxShownSlide: 3,
      totalSlides: 5,
    });
    const scrolledBack = selectViewingSlide(initial, 2, 5);
    const presenterReturned = onPresenterSlideChanged(scrolledBack, 2, 5, {
      hasDraftText: false,
    });

    expect(presenterReturned).toEqual({
      presenterSlide: 2,
      viewingSlide: 2,
      maxShownSlide: 3,
      hasUpdate: false,
    });
    expect(shouldShowReturnToLatest(presenterReturned)).toBe(false);
  });

  test("発表者のスライド番号が同じままのとき、hasUpdate を変えない", () => {
    const initial = createSlideFollowState({
      presenterSlide: 3,
      maxShownSlide: 3,
      totalSlides: 5,
    });
    const scrolledBack = selectViewingSlide(initial, 1, 5);
    const sameSlide = onPresenterSlideChanged(scrolledBack, 3, 5, { hasDraftText: false });
    expect(sameSlide).toEqual(scrolledBack);
  });
});

describe("selectViewingSlide", () => {
  test("出したスライドの範囲に収めて見ているスライドを移し、現在スライドに戻ったら hasUpdate を消す", () => {
    const initial = createSlideFollowState({
      presenterSlide: 3,
      maxShownSlide: 3,
      totalSlides: 5,
    });
    const moved = selectViewingSlide(initial, 1, 5);
    const updated = onPresenterSlideChanged(moved, 4, 5, { hasDraftText: false });
    expect(updated.hasUpdate).toBe(true);

    // まだ発表者のスライドではない 2 枚目へ動いても hasUpdate は残る
    const stillBehind = selectViewingSlide(updated, 2, 5);
    expect(stillBehind.viewingSlide).toBe(2);
    expect(stillBehind.hasUpdate).toBe(true);

    // 発表者の出していない 5 枚目を指定しても maxShownSlide の 4 枚目に丸められ、最新なので hasUpdate が消える
    const reachedLatest = selectViewingSlide(stillBehind, 5, 5);
    expect(reachedLatest.viewingSlide).toBe(4);
    expect(reachedLatest.hasUpdate).toBe(false);
    expect(shouldShowReturnToLatest(reachedLatest)).toBe(false);

    // 1 未満を指定しても 1 枚目に丸める
    expect(selectViewingSlide(reachedLatest, 0, 5).viewingSlide).toBe(1);
  });
});

describe("returnToLatest", () => {
  test("発表者の現在スライドに戻り hasUpdate が false になる", () => {
    const initial = createSlideFollowState({
      presenterSlide: 2,
      maxShownSlide: 2,
      totalSlides: 5,
    });
    const held = onPresenterSlideChanged(initial, 4, 5, { hasDraftText: true });
    expect(held.viewingSlide).toBe(2);
    expect(held.hasUpdate).toBe(true);

    const returned = returnToLatest(held);
    expect(returned).toEqual({
      presenterSlide: 4,
      viewingSlide: 4,
      maxShownSlide: 4,
      hasUpdate: false,
    });
    expect(shouldShowReturnToLatest(returned)).toBe(false);
  });
});

describe("syncSlideRange", () => {
  test("引き直しで maxShownSlide が増えたとき上限を広げ、見ているスライドは保つ", () => {
    const state = selectViewingSlide(
      createSlideFollowState({ presenterSlide: 3, maxShownSlide: 3, totalSlides: 6 }),
      2,
      6,
    );
    const synced = syncSlideRange(state, 5, 6);
    expect(synced.maxShownSlide).toBe(5);
    expect(synced.viewingSlide).toBe(2);
  });

  test("スライド総数が減ったとき上限と見ているスライドを総数に丸める", () => {
    const state = createSlideFollowState({ presenterSlide: 4, maxShownSlide: 5, totalSlides: 5 });
    const synced = syncSlideRange(state, 5, 3);
    expect(synced).toEqual({
      presenterSlide: 3,
      viewingSlide: 3,
      maxShownSlide: 3,
      hasUpdate: false,
    });
  });
});

describe("pastSlideTagForComment", () => {
  function comment(slideNumber: number, position: Exclamation["position"]) {
    return { slideNumber, position };
  }

  test("前のスライドに置いた位置つきコメントのとき「スライド N」を返す", () => {
    expect(pastSlideTagForComment(comment(2, { x: 0.4, y: 0.5 }), 3)).toBe("スライド 2");
    expect(pastSlideTagForComment(comment(1, { x: 0, y: 0 }), 3)).toBe("スライド 1");
  });

  test("位置なしのコメントのとき前のスライド番号でも null を返す", () => {
    expect(pastSlideTagForComment(comment(2, null), 3)).toBeNull();
    expect(pastSlideTagForComment(comment(3, null), 3)).toBeNull();
  });

  test("現在のスライドと同じかそれ以降のスライドに置いた位置つきコメントのとき null を返す", () => {
    expect(pastSlideTagForComment(comment(3, { x: 0.5, y: 0.5 }), 3)).toBeNull();
    expect(pastSlideTagForComment(comment(4, { x: 0.5, y: 0.5 }), 3)).toBeNull();
  });

  test("比較対象のスライド番号が null のとき null を返す", () => {
    expect(pastSlideTagForComment(comment(2, { x: 0.5, y: 0.5 }), null)).toBeNull();
  });
});
