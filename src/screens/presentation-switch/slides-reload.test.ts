import { expect, test, vi } from "vitest";
import { createConnectionListeners } from "../../features/sync/connection-listeners";
import { reloadOnOpenAndSlidesChanged } from "./slides-reload";

function setup() {
  const reload = vi.fn<() => void>();
  const connection = createConnectionListeners();
  const observeSlide = vi.fn<(slide: number) => void>();
  connection.listen(reloadOnOpenAndSlidesChanged(reload, observeSlide));
  return { reload, connection, observeSlide };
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

test("名前入力や待機中も snapshot、切り替え、再開で届いた番号を順に渡す", () => {
  const { connection, observeSlide } = setup();
  connection.onMessage({ type: "snapshot", state: "presenting", startedAt: 1, currentSlide: 3 });
  for (const currentSlide of [5, 3])
    connection.onMessage({ type: "current_slide_changed", currentSlide });
  connection.onMessage({
    type: "state_changed",
    state: "preparing",
    startedAt: 1,
    currentSlide: null,
  });
  connection.onMessage({
    type: "state_changed",
    state: "presenting",
    startedAt: 2,
    currentSlide: 2,
  });
  expect(observeSlide.mock.calls).toEqual([[3], [5], [3], [2]]);
});
