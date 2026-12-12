import type { Exclamation } from "@shared/exclamation";
import { expect, test } from "vitest";
import {
  MAX_ANIMATION_STARTS_PER_SECOND,
  MAX_VISIBLE_ANIMATIONS,
} from "../../features/exclamation/animation-limits";
import { heldAnimationDurationMs } from "../../features/exclamation/held-playback";
import { animationDurationMs } from "../../features/exclamation/kind-animations";
import {
  createSlideAnimationState,
  expireSlideAnimations,
  nextExpiryAt,
  onExclamationArrived,
  onSlideChange,
  type SlideAnimationState,
} from "./slide-animation-state";

const HOLD_MS = 3000;

function exclamation(id: string, overrides: Partial<Exclamation> = {}): Exclamation {
  return {
    id,
    slideNumber: 1,
    position: { x: 0.5, y: 0.5 },
    kind: "wa",
    text: null,
    username: null,
    sentAt: 0,
    ...overrides,
  };
}

function arrive(state: SlideAnimationState, incoming: Exclamation, now: number) {
  return onExclamationArrived(state, incoming, now, HOLD_MS);
}

test("見ているスライドに置かれたリアクションは、止めずにアニメーションの長さだけ出す", () => {
  const state = arrive(createSlideAnimationState(1), exclamation("a"), 1000);
  expect(state.animations).toEqual([
    {
      id: "a",
      kind: "wa",
      position: { x: 0.5, y: 0.5 },
      expiresAt: 1000 + animationDurationMs("wa"),
    },
  ]);
});

test("位置つきのコメントは、文章を出している時間だけ止めて、その分だけ長く出す", () => {
  const state = arrive(
    createSlideAnimationState(1),
    exclamation("a", { kind: "atsui", text: "すごい" }),
    1000,
  );
  expect(state.animations[0]).toMatchObject({
    holdMs: HOLD_MS,
    expiresAt: 1000 + heldAnimationDurationMs("atsui", HOLD_MS),
  });
});

test("文章を出さない設定（0 以下）のときと、文章が空白だけのときは止めない", () => {
  const noBubble = onExclamationArrived(
    createSlideAnimationState(1),
    exclamation("a", { text: "すごい" }),
    0,
    0,
  );
  expect(noBubble.animations[0]?.holdMs).toBeUndefined();
  const blank = arrive(createSlideAnimationState(1), exclamation("b", { text: "  " }), 0);
  expect(blank.animations[0]?.holdMs).toBeUndefined();
});

test("再生中に同じ新着を受け取っても、開始回数と終了時刻を変えない", () => {
  const item = exclamation("a", { text: "すごい" });
  const shown = arrive(createSlideAnimationState(1), item, 0);
  expect(arrive(shown, item, 300)).toBe(shown);
});

test("違うスライドに置かれたものと、位置のないコメントには出さない", () => {
  const initial = createSlideAnimationState(1);
  expect(arrive(initial, exclamation("a", { slideNumber: 2 }), 0)).toBe(initial);
  expect(arrive(initial, exclamation("b", { position: null, text: "実況" }), 0)).toBe(initial);
});

test("違うスライドを見ている間に置かれたものは、そのスライドへ動いても出さない", () => {
  const arrived = arrive(createSlideAnimationState(1), exclamation("a", { slideNumber: 2 }), 0);
  expect(onSlideChange(arrived, 2).animations).toEqual([]);
});

test("スライドを替えると、出していたアニメーションを消す。戻っても出さない", () => {
  const shown = arrive(createSlideAnimationState(1), exclamation("a"), 0);
  const moved = onSlideChange(shown, 2);
  expect(moved.animations).toEqual([]);
  expect(onSlideChange(moved, 1).animations).toEqual([]);
  expect(onSlideChange(shown, 1)).toBe(shown);
});

test("1秒に始める数の上限を超えたものは出さず、1秒たつとまた出す", () => {
  let state = createSlideAnimationState(1);
  for (let i = 0; i < MAX_ANIMATION_STARTS_PER_SECOND; i++) {
    state = arrive(state, exclamation(`a${i}`), 1000 + i);
  }
  expect(state.animations).toHaveLength(MAX_ANIMATION_STARTS_PER_SECOND);

  const over = arrive(state, exclamation("over"), 1999);
  expect(over).toBe(state);

  // 最初の1件を始めてから、ちょうど1秒たった
  const later = arrive(state, exclamation("later"), 2000);
  expect(later.animations.map((item) => item.id)).toContain("later");
});

test("1秒の上限は、スライドを替えても数え続ける", () => {
  let state = createSlideAnimationState(1);
  for (let i = 0; i < MAX_ANIMATION_STARTS_PER_SECOND; i++) {
    state = arrive(state, exclamation(`a${i}`), 1000);
  }
  const moved = onSlideChange(state, 2);
  expect(arrive(moved, exclamation("b", { slideNumber: 2 }), 1500)).toBe(moved);
});

test("一度に出す数の上限を超えたら、古いものから消す", () => {
  let state = createSlideAnimationState(1);
  // 止めているコメントは長く残るので、1秒の上限に当たらない間隔でも数がたまる
  const count = MAX_VISIBLE_ANIMATIONS + 2;
  for (let i = 0; i < count; i++) {
    state = arrive(state, exclamation(`a${i}`, { text: "コメント" }), i * 40);
  }
  expect(state.animations).toHaveLength(MAX_VISIBLE_ANIMATIONS);
  expect(state.animations[0]?.id).toBe("a2");
  expect(state.animations.at(-1)?.id).toBe(`a${count - 1}`);
});

test("終わる時刻になったアニメーションだけを消す", () => {
  let state = arrive(createSlideAnimationState(1), exclamation("reaction"), 0);
  state = arrive(state, exclamation("comment", { text: "すごい" }), 0);
  const reactionEnd = animationDurationMs("wa");
  expect(nextExpiryAt(state)).toBe(reactionEnd);

  expect(expireSlideAnimations(state, reactionEnd - 1)).toBe(state);
  const afterReaction = expireSlideAnimations(state, reactionEnd);
  expect(afterReaction.animations.map((item) => item.id)).toEqual(["comment"]);

  const afterComment = expireSlideAnimations(afterReaction, nextExpiryAt(afterReaction)!);
  expect(afterComment.animations).toEqual([]);
  expect(nextExpiryAt(afterComment)).toBeNull();
});
