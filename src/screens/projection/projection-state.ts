import type { Exclamation, ExclamationPosition } from "@shared/exclamation";
import type { ServerMessage } from "@shared/messages";
import type { PresentationProgress } from "@shared/presentation";

type VisibleExclamation = Pick<Exclamation, "id" | "kind"> & {
  position: ExclamationPosition;
  expiresAt: number;
};
export type ProjectionState = PresentationProgress & {
  exclamations: VisibleExclamation[];
  // ページが替わっても、会場スクリーン全体で直近1秒の開始件数を数える。
  recentStarts: number[];
};

export const DISPLAY_DURATION_MS = 3000;
const MAX_VISIBLE = 30;
const MAX_STARTS_PER_SECOND = 5;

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
      if (starts.length >= MAX_STARTS_PER_SECOND) return projection;
      return {
        ...projection,
        recentStarts: [...starts, receivedAt],
        exclamations: [
          ...projection.exclamations,
          { id, kind, position, expiresAt: receivedAt + DISPLAY_DURATION_MS },
        ].slice(-MAX_VISIBLE),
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
