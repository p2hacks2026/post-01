import type { ConnectionListener } from "../../features/sync/connection-listeners";

export function reloadOnOpenAndSlidesChanged(reload: () => void): ConnectionListener {
  return {
    onOpen: () => reload(),
    onMessage: (message) => {
      if (message.type === "slides_changed") reload();
    },
  };
}
