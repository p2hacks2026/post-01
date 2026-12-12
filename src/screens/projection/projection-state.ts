import type { Exclamation, ExclamationPosition } from "@shared/exclamation";
import type { ServerMessage } from "@shared/messages";
import type { PresentationProgress } from "@shared/presentation";
import {
  MAX_ANIMATION_STARTS_PER_SECOND,
  MAX_VISIBLE_ANIMATIONS,
} from "../../features/exclamation/animation-limits";
import { animationDurationMs } from "../../features/exclamation/kind-animations";

type VisibleExclamation = Pick<Exclamation, "id" | "kind"> & {
  position: ExclamationPosition;
  expiresAt: number;
};
export type ProjectionState = PresentationProgress & {
  exclamations: VisibleExclamation[];
  // ページが替わっても、会場スクリーン全体で直近1秒の開始件数を数える。
  recentStarts: number[];
};

export function updateProjection(
  projection: ProjectionState,
  message: ServerMessage,
  receivedAt: number,
): ProjectionState {
  switch (message.type) {
    case "snapshot":
    case "state_changed":
      if (projection.state === message.state && projection.currentSlide === message.currentSlide) {
        return projection;
      }
      return {
        ...projection,
        state: message.state,
        currentSlide: message.currentSlide,
        exclamations: [],
      };
    case "current_slide_changed":
      if (projection.state !== "presenting" || projection.currentSlide === message.currentSlide) {
        return projection;
      }
      return { ...projection, currentSlide: message.currentSlide, exclamations: [] };
    case "exclamation_added": {
      const { slideNumber, id, kind, position } = message.exclamation;
      // 位置のない「！」は映さない
      if (
        projection.state !== "presenting" ||
        projection.currentSlide !== slideNumber ||
        position === null
      ) {
        return projection;
      }
      const starts = projection.recentStarts.filter((time) => time > receivedAt - 1000);
      if (starts.length >= MAX_ANIMATION_STARTS_PER_SECOND) return projection;
      return {
        ...projection,
        recentStarts: [...starts, receivedAt],
        exclamations: [
          ...projection.exclamations,
          { id, kind, position, expiresAt: receivedAt + animationDurationMs(kind) },
        ].slice(-MAX_VISIBLE_ANIMATIONS),
      };
    }
    case "exclamation_words_added":
    case "exclamation_reactions_changed":
    case "timer_changed":
      return projection;
    // 新しい画像の URL は、ProjectionScreenContainer が発表を引き直して使う
    case "slides_changed":
      return projection;
  }
}

export function expireExclamations(projection: ProjectionState, now: number): ProjectionState {
  return {
    ...projection,
    exclamations: projection.exclamations.filter((item) => item.expiresAt > now),
  };
}
