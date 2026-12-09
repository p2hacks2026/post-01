import type { Exclamation } from "@shared/exclamation";
import type { SlidePosition } from "./slide-position";

export type DraftStatus = "editing" | "sending" | "failed";

export type CommentState = {
  // 入力の枠。出していないときは null
  draft: { position: SlidePosition; status: DraftStatus } | null;
  // 押して吹き出しを出している「！」
  pinnedId: string | null;
  // 送った直後に3秒間吹き出しを出す「！」
  justSent: Exclamation | null;
};

export type CommentAction =
  | { type: "slidePressed"; position: SlidePosition }
  // スライドの外（画面の余白）を押したとき。種類のバーを押したときは送らない
  | { type: "outsidePressed" }
  | { type: "exclamationPressed"; exclamation: Exclamation }
  | { type: "sendStarted" }
  | { type: "sendSucceeded"; exclamation: Exclamation }
  | { type: "sendFailed" }
  | { type: "slideChanged" }
  | { type: "justSentExpired" };

export const initialCommentState: CommentState = { draft: null, pinnedId: null, justSent: null };

export function commentReducer(state: CommentState, action: CommentAction): CommentState {
  switch (action.type) {
    case "slidePressed":
      if (state.draft?.status === "sending") return state;
      if (state.draft !== null) return { ...state, draft: null };
      // 押して出した吹き出しを消すための押下では、入力の枠を出さない
      if (state.pinnedId !== null) return { ...state, pinnedId: null };
      return {
        ...state,
        draft: { position: action.position, status: "editing" },
      };
    case "outsidePressed":
      if (state.draft?.status === "sending") return state;
      return { ...state, draft: null, pinnedId: null };
    case "exclamationPressed":
      if (state.draft?.status === "sending") return state;
      if (state.draft !== null) return { ...state, draft: null };
      // 文章のない「！」は吹き出しを出さないので、押して出した吹き出しを消すだけにする
      return {
        ...state,
        pinnedId: action.exclamation.text === null ? null : action.exclamation.id,
      };
    case "sendStarted":
      if (state.draft === null || state.draft.status === "sending") return state;
      return { ...state, draft: { ...state.draft, status: "sending" } };
    case "sendSucceeded":
      return { ...state, draft: null, justSent: action.exclamation };
    case "sendFailed":
      if (state.draft === null) return state;
      return { ...state, draft: { ...state.draft, status: "failed" } };
    case "slideChanged":
      return { ...state, pinnedId: null, justSent: null };
    case "justSentExpired":
      return { ...state, justSent: null };
  }
}
