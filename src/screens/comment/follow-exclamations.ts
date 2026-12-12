import type { Exclamation, ExclamationList } from "@shared/exclamation";
import type { ConnectionListener } from "../../features/sync/connection-listeners";
import { addExclamations } from "./comment-state";

// 取れなかった一覧は、次につないだときに取り直す
export function followExclamations(
  listen: (listener: ConnectionListener) => () => void,
  loadList: () => Promise<ExclamationList | null>,
  update: (change: (current: readonly Exclamation[]) => readonly Exclamation[]) => void,
  onAdded?: (exclamation: Exclamation) => void,
): () => void {
  let stopped = false;
  const add = (incoming: readonly Exclamation[]) => {
    if (!stopped) update((current) => addExclamations(current, incoming));
  };
  const addListed = () => {
    loadList().then(
      (list) => {
        if (list !== null) add(list.exclamations);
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
    },
  });
  addListed();
  return () => {
    stopped = true;
    unlisten();
  };
}
