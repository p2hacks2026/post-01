import type { Exclamation } from "@shared/exclamation";
import type { SlidePosition } from "./slide-position";

export type CommentState = {
  // 入力の枠。出していないときは null
  draft: { position: SlidePosition; sending: boolean; failed: boolean } | null;
  // 押して吹き出しを出している「！」
  pinnedId: string | null;
  // 送った直後に3秒間吹き出しを出す「！」
  justSent: Exclamation | null;
};

export type CommentAction =
  | { type: "slidePressed"; position: SlidePosition }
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
      if (state.draft?.sending) return state;
      if (state.draft !== null) return { ...state, draft: null };
      // 押して出した吹き出しを消すための押下では、入力の枠を出さない
      if (state.pinnedId !== null) return { ...state, pinnedId: null };
      return {
        ...state,
        draft: { position: action.position, sending: false, failed: false },
      };
    case "exclamationPressed":
      if (state.draft?.sending) return state;
      if (state.draft !== null) return { ...state, draft: null };
      // 文章のない「！」は吹き出しを出さないので、押して出した吹き出しを消すだけにする
      return {
        ...state,
        pinnedId: action.exclamation.text === null ? null : action.exclamation.id,
      };
    case "sendStarted":
      if (state.draft === null || state.draft.sending) return state;
      return { ...state, draft: { ...state.draft, sending: true, failed: false } };
    case "sendSucceeded":
      return { ...state, draft: null, justSent: action.exclamation };
    case "sendFailed":
      if (state.draft === null) return state;
      return { ...state, draft: { ...state.draft, sending: false, failed: true } };
    case "slideChanged":
      return { ...state, pinnedId: null, justSent: null };
    case "justSentExpired":
      return { ...state, justSent: null };
  }
}
