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

test("現在のスライドの「！」は位置と種類を表示し、それぞれ受信から3秒で消える", () => {
  const first = updateProjection(presenting, reaction("a", 1), 1000);
  const both = updateProjection(first, reaction("b", 1), 2000);
  expect(expireExclamations(both, 3999).exclamations).toEqual([
    { id: "a", kind: "wa", position: { x: 0.25, y: 0.75 }, expiresAt: 4000 },
    { id: "b", kind: "wa", position: { x: 0.25, y: 0.75 }, expiresAt: 5000 },
  ]);
  const afterFirst = expireExclamations(both, 4000);
  expect(afterFirst.exclamations.map((item) => item.id)).toEqual(["b"]);
  expect(expireExclamations(afterFirst, 5000).exclamations).toEqual([]);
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

test("準備中は「！」を出さず、開始後に出し、終了時は最後のスライドだけを残す", () => {
  const preparing: ProjectionState = { ...presenting, state: "preparing", currentSlide: null };
  expect(updateProjection(preparing, reaction("a", 1), 0)).toEqual(preparing);
  const started = updateProjection(
    preparing,
    { type: "state_changed", state: "presenting", currentSlide: 1, startedAt: 1 },
    1,
  );
  const showing = updateProjection(started, reaction("b", 1), 2);
  expect(showing.exclamations.map((item) => item.id)).toEqual(["b"]);
  const ended = updateProjection(
    showing,
    { type: "state_changed", state: "ended", currentSlide: 1, startedAt: 1 },
    3,
  );
  expect(ended).toMatchObject({ state: "ended", currentSlide: 1, exclamations: [] });
  expect(updateProjection(ended, reaction("c", 1), 4)).toEqual(ended);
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

test("ページをまたいでも直近1秒で5件まで受け付け、超えた分は後から表示しない", () => {
  let state = updateProjection(presenting, reaction("別ページ", 2), 950);
  for (let i = 0; i < 5; i++) {
    state = updateProjection(state, reaction(String(i), 1), 999 + i * 10);
  }
  expect(state.exclamations.map((item) => item.id)).toEqual(["0", "1", "2", "3", "4"]);
  state = updateProjection(state, { type: "current_slide_changed", currentSlide: 2 }, 1100);
  state = updateProjection(state, reaction("6件目", 2), 1998);
  expect(state.exclamations).toEqual([]);
  state = updateProjection(state, reaction("解禁後", 2), 1999);
  state = updateProjection(state, reaction("まだ上限", 2), 2000);
  expect(state.exclamations.map((item) => item.id)).toEqual(["解禁後"]);
});

test("同時に30件までは保ち、31件目を受け付けたら一番古い「！」から外す", () => {
  const existing = Array.from({ length: 29 }, (_, id) => ({
    id: String(id),
    kind: "wa" as const,
    position: { x: 0, y: 0 },
    expiresAt: 4000,
  }));
  const full = updateProjection({ ...presenting, exclamations: existing }, reaction("29", 1), 2000);
  expect(full.exclamations.map((item) => item.id)).toEqual(
    Array.from({ length: 30 }, (_, i) => String(i)),
  );
  const overflow = updateProjection(full, reaction("30", 1), 2010);
  expect(overflow.exclamations.map((item) => item.id)).toEqual(
    Array.from({ length: 30 }, (_, i) => String(i + 1)),
  );
});
