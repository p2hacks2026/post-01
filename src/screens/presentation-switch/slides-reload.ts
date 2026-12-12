import type { ConnectionListener } from "../../features/sync/connection-listeners";

export function reloadOnOpenAndSlidesChanged(
  reload: () => void,
  observeSlide: (slide: number) => void,
): ConnectionListener {
  return {
    onOpen: reload,
    onMessage: (message) => {
      if (message.type === "slides_changed") reload();
      if ("currentSlide" in message && message.currentSlide !== null)
        observeSlide(message.currentSlide);
    },
  };
}
