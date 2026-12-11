import { expect, test, vi } from "vitest";
import { createConnectionListeners } from "../../features/sync/connection-listeners";
import { reloadOnOpenAndSlidesChanged } from "./slides-reload";

function setup() {
  const reload = vi.fn<() => void>();
  const connection = createConnectionListeners();
  connection.listen(reloadOnOpenAndSlidesChanged(reload));
  return { reload, connection };
}

test("最初につながったときも、つなぎ直したときも引き直す", () => {
  const { reload, connection } = setup();
  connection.onOpen(false);
  expect(reload).toHaveBeenCalledTimes(1);
  connection.onOpen(true);
  expect(reload).toHaveBeenCalledTimes(2);
});

test("PDF を入れ直したメッセージで引き直し、ほかのメッセージでは引き直さない", () => {
  const { reload, connection } = setup();
  connection.onMessage({ type: "slides_changed" });
  expect(reload).toHaveBeenCalledTimes(1);
  connection.onMessage({ type: "current_slide_changed", currentSlide: 2 });
  connection.onMessage({
    type: "state_changed",
    state: "presenting",
    currentSlide: 1,
    startedAt: 1,
  });
  expect(reload).toHaveBeenCalledTimes(1);
});
