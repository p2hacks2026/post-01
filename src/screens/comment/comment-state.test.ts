import type { Exclamation } from "@shared/exclamation";
import { expect, test } from "vitest";
import { type CommentState, commentReducer, initialCommentState } from "./comment-state";

const position = { x: 0.5, y: 0.5 };

function exclamation(id: string, text: string | null): Exclamation {
  return { id, slideNumber: 1, position, kind: "wa", text, username: null, sentAt: 0 };
}

const withDraft: CommentState = {
  ...initialCommentState,
  draft: { position, status: "editing" },
};
const sending: CommentState = {
  ...initialCommentState,
  draft: { position, status: "sending" },
};
const pinned: CommentState = { ...initialCommentState, pinnedId: "a" };

test("何も出していないときにスライドを押すと、押した位置に入力の枠を出す", () => {
  expect(commentReducer(initialCommentState, { type: "slidePressed", position }).draft).toEqual({
    position,
    status: "editing",
  });
});

test("押して出した吹き出しがあるときにスライドを押すと、吹き出しを消し、入力の枠は出さない", () => {
  const next = commentReducer(pinned, { type: "slidePressed", position });
  expect(next.pinnedId).toBeNull();
  expect(next.draft).toBeNull();
});

test("入力の枠が出ているときにスライドを押すと、送信せずに枠を閉じる", () => {
  expect(commentReducer(withDraft, { type: "slidePressed", position }).draft).toBeNull();
});

test("送信の結果を待っている間は、スライドを押しても枠を閉じない", () => {
  expect(commentReducer(sending, { type: "slidePressed", position })).toBe(sending);
});

test("スライドの外を押すと、入力の枠と押して出した吹き出しを閉じる", () => {
  const next = commentReducer({ ...withDraft, pinnedId: "a" }, { type: "outsidePressed" });
  expect(next.draft).toBeNull();
  expect(next.pinnedId).toBeNull();
});

test("送信の結果を待っている間は、スライドの外を押しても枠を閉じない", () => {
  expect(commentReducer(sending, { type: "outsidePressed" })).toBe(sending);
});

test("文章のある「！」を押すと、その吹き出しを出す", () => {
  expect(
    commentReducer(initialCommentState, {
      type: "exclamationPressed",
      exclamation: exclamation("b", "なるほど"),
    }).pinnedId,
  ).toBe("b");
});

test("文章のない「！」を押すと、押して出した吹き出しを消すだけにする", () => {
  expect(
    commentReducer(pinned, { type: "exclamationPressed", exclamation: exclamation("b", null) })
      .pinnedId,
  ).toBeNull();
});

test("入力の枠が出ているときに「！」を押すと、枠を閉じるだけで吹き出しは出さない", () => {
  const next = commentReducer(withDraft, {
    type: "exclamationPressed",
    exclamation: exclamation("b", "なるほど"),
  });
  expect(next.draft).toBeNull();
  expect(next.pinnedId).toBeNull();
});

test("送信の結果を待っている間は、「！」を押しても枠を閉じない", () => {
  expect(
    commentReducer(sending, { type: "exclamationPressed", exclamation: exclamation("b", "あ") }),
  ).toBe(sending);
});

test("送信に失敗すると、枠を残してもう一度送信できる状態にする", () => {
  const failed = commentReducer(sending, { type: "sendFailed" });
  expect(failed.draft).toEqual({ position, status: "failed" });
  expect(commentReducer(failed, { type: "sendStarted" }).draft).toEqual({
    position,
    status: "sending",
  });
});

test("送信に成功すると、枠を閉じて送った「！」の吹き出しを出す", () => {
  const sent = exclamation("c", "すごい");
  const next = commentReducer(sending, { type: "sendSucceeded", exclamation: sent });
  expect(next.draft).toBeNull();
  expect(next.justSent).toBe(sent);
});

test("スライドが切り替わると、押して出した吹き出しと送った直後の吹き出しを消す", () => {
  const next = commentReducer(
    { ...pinned, justSent: exclamation("c", "すごい") },
    { type: "slideChanged" },
  );
  expect(next.pinnedId).toBeNull();
  expect(next.justSent).toBeNull();
});
