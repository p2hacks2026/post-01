import type { AudienceExclamationList, Exclamation } from "@shared/exclamation";
import type { ConnectionListener } from "../../features/sync/connection-listeners";
import {
  applyReactionsChanged,
  reactionsFromList,
  type CommentReactions,
} from "./comment-reactions";
import { addExclamations } from "./comment-state";

// 取れなかった一覧は、次につないだときに取り直す
export function followExclamations(
  listen: (listener: ConnectionListener) => () => void,
  loadList: () => Promise<AudienceExclamationList | null>,
  update: (change: (current: readonly Exclamation[]) => readonly Exclamation[]) => void,
  updateReactions: (change: (current: CommentReactions) => CommentReactions) => void,
  onAdded?: (exclamation: Exclamation) => void,
): () => void {
  let stopped = false;
  const add = (incoming: readonly Exclamation[]) => {
    if (!stopped) update((current) => addExclamations(current, incoming));
  };
  const addListed = () => {
    loadList().then(
      (list) => {
        if (list === null || stopped) return;
        add(list.exclamations);
        updateReactions(() => reactionsFromList(list));
      },
      () => {},
    );
  };

  const unlisten = listen({
    onOpen: addListed,
    onMessage: (message) => {
      if (message.type === "exclamation_added") {
        add([message.exclamation]);
        if (!stopped) onAdded?.(message.exclamation);
      }
      if (message.type === "exclamation_reactions_changed" && !stopped) {
        updateReactions((current) => applyReactionsChanged(current, message));
      }
    },
  });
  addListed();
  return () => {
    stopped = true;
    unlisten();
  };
}
