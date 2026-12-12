import type { ServerMessage } from "@shared/messages";
import { expect, test } from "vitest";
import { expireExclamations, type ProjectionState, updateProjection } from "./projection-state";

const presenting: ProjectionState = {
  state: "presenting",
  currentSlide: 1,
  exclamations: [],
  recentStarts: [],
};

function reaction(id: string, slideNumber: number): ServerMessage {
  return {
    type: "exclamation_added",
    exclamation: {
      id,
      slideNumber,
      kind: "wa",
      position: { x: 0.25, y: 0.75 },
      text: "感想",
      username: "聴取者",
      sentAt: 0,
    },
  };
}

test("現在のスライドの「！」は位置と種類を表示し、それぞれ受信からアニメーションの長さの1.5秒で消える", () => {
  const first = updateProjection(presenting, reaction("a", 1), 1000);
  const both = updateProjection(first, reaction("b", 1), 2000);
  expect(expireExclamations(both, 2499).exclamations).toEqual([
    { id: "a", kind: "wa", position: { x: 0.25, y: 0.75 }, expiresAt: 2500 },
    { id: "b", kind: "wa", position: { x: 0.25, y: 0.75 }, expiresAt: 3500 },
  ]);
  const afterFirst = expireExclamations(both, 2500);
  expect(afterFirst.exclamations.map((item) => item.id)).toEqual(["b"]);
  expect(expireExclamations(afterFirst, 3500).exclamations).toEqual([]);
});

test("別のスライドに届いた「！」は、そのスライドに移っても出さない", () => {
  const ignored = updateProjection(presenting, reaction("a", 2), 0);
  expect(ignored.exclamations).toEqual([]);
  const switched = updateProjection(ignored, { type: "current_slide_changed", currentSlide: 2 }, 1);
  expect(switched).toEqual({ ...presenting, currentSlide: 2 });
});

test("位置のない「！」は、いまのスライドへのものでも出さず、出せる数にも数えない", () => {
  const added = reaction("a", 1);
  if (added.type !== "exclamation_added") throw new Error("unexpected message");
  const positionless: ServerMessage = {
    ...added,
    exclamation: { ...added.exclamation, position: null },
  };
  expect(updateProjection(presenting, positionless, 0)).toEqual(presenting);
});

test("同じスライド番号の再通知では「！」を保ち、別のスライドには持ち越さない", () => {
  const showing = updateProjection(presenting, reaction("a", 1), 0);
  const same = updateProjection(showing, { type: "current_slide_changed", currentSlide: 1 }, 1);
  expect(same.exclamations).toEqual(showing.exclamations);
  const next = updateProjection(same, { type: "current_slide_changed", currentSlide: 2 }, 2);
  expect(next.exclamations).toEqual([]);
  const back = updateProjection(next, { type: "current_slide_changed", currentSlide: 1 }, 3);
  expect(back.exclamations).toEqual([]);
});

test("準備中は「！」を出さず、開始後に出す", () => {
  const preparing: ProjectionState = { ...presenting, state: "preparing", currentSlide: null };
  expect(updateProjection(preparing, reaction("a", 1), 0)).toEqual(preparing);
  const started = updateProjection(
    preparing,
    { type: "state_changed", state: "presenting", currentSlide: 1, startedAt: 1 },
    1,
  );
  const showing = updateProjection(started, reaction("b", 1), 2);
  expect(showing.exclamations.map((item) => item.id)).toEqual(["b"]);
});

test("終了すると「！」を消し、新規の「！」とスライド切り替えを受け付けない", () => {
  const showing = updateProjection(presenting, reaction("a", 1), 0);
  const ended = updateProjection(
    showing,
    { type: "state_changed", state: "ended", currentSlide: 1, startedAt: 1 },
    1,
  );
  expect(ended).toMatchObject({ state: "ended", currentSlide: 1, exclamations: [] });
  expect(updateProjection(ended, reaction("b", 1), 2)).toEqual(ended);
  expect(updateProjection(ended, { type: "current_slide_changed", currentSlide: 2 }, 3)).toEqual(
    ended,
  );
});

test("終了した発表が state_changed で発表中に戻ると、「！」とスライド切り替えを再び受け付ける", () => {
  const ended: ProjectionState = {
    state: "ended",
    currentSlide: 3,
    exclamations: [],
    recentStarts: [],
  };
  const resumed = updateProjection(
    ended,
    { type: "state_changed", state: "presenting", currentSlide: 3, startedAt: 1 },
    1000,
  );
  expect(resumed).toMatchObject({ state: "presenting", currentSlide: 3, exclamations: [] });
  const showing = updateProjection(resumed, reaction("a", 3), 1001);
  expect(showing.exclamations.map((item) => item.id)).toEqual(["a"]);
  const switched = updateProjection(
    showing,
    { type: "current_slide_changed", currentSlide: 4 },
    1002,
  );
  expect(switched).toMatchObject({ state: "presenting", currentSlide: 4, exclamations: [] });
});

test("終了中に再接続して発表中に戻っていた場合は、snapshot で発表中に戻る", () => {
  const ended: ProjectionState = {
    state: "ended",
    currentSlide: 2,
    exclamations: [],
    recentStarts: [],
  };
  const reconnected = updateProjection(
    ended,
    { type: "snapshot", state: "presenting", currentSlide: 2, startedAt: 1 },
    1000,
  );
  expect(reconnected).toMatchObject({ state: "presenting", currentSlide: 2, exclamations: [] });
});

test("再接続時の snapshot で現在のスライドに追いつき、前のスライドの「！」を消す", () => {
  const showing = updateProjection(presenting, reaction("a", 1), 0);
  const reconnected = updateProjection(
    showing,
    { type: "snapshot", state: "presenting", currentSlide: 3, startedAt: 1 },
    1500,
  );
  expect(reconnected).toMatchObject({ state: "presenting", currentSlide: 3, exclamations: [] });
});

test("ページをまたいでも直近1秒で30件まで受け付け、超えた分は後から表示しない", () => {
  let state = updateProjection(presenting, reaction("別ページ", 2), 950);
  for (let i = 0; i < 30; i++) {
    state = updateProjection(state, reaction(String(i), 1), i === 0 ? 960 : 970 + i);
  }
  expect(state.exclamations.map((item) => item.id)).toEqual(
    Array.from({ length: 30 }, (_, i) => String(i)),
  );
  state = updateProjection(state, { type: "current_slide_changed", currentSlide: 2 }, 1100);
  state = updateProjection(state, reaction("31件目", 2), 1959);
  expect(state.exclamations).toEqual([]);
  state = updateProjection(state, reaction("解禁後", 2), 1960);
  state = updateProjection(state, reaction("まだ上限", 2), 1961);
  expect(state.exclamations.map((item) => item.id)).toEqual(["解禁後"]);
});

test("同時に50件までは保ち、51件目を受け付けたら一番古い「！」から外す", () => {
  const existing = Array.from({ length: 49 }, (_, id) => ({
    id: String(id),
    kind: "wa" as const,
    position: { x: 0, y: 0 },
    expiresAt: 4000,
  }));
  const full = updateProjection({ ...presenting, exclamations: existing }, reaction("49", 1), 2000);
  expect(full.exclamations.map((item) => item.id)).toEqual(
    Array.from({ length: 50 }, (_, i) => String(i)),
  );
  const overflow = updateProjection(full, reaction("50", 1), 2010);
  expect(overflow.exclamations.map((item) => item.id)).toEqual(
    Array.from({ length: 50 }, (_, i) => String(i + 1)),
  );
});
