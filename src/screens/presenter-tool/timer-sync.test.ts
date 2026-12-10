import type { PresenterTimer } from "@shared/timer";
import { expect, test, vi } from "vitest";
import { TimerSync } from "./timer-sync";

function deferred() {
  let resolve!: (timer: PresenterTimer) => void;
  const promise = new Promise<PresenterTimer>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

test("GET の応答を、経過時間の状態として渡す", async () => {
  const onChange = vi.fn();
  const sync = new TimerSync(async () => ({ timerStartedAt: 1000 }), onChange);
  await sync.load();
  expect(onChange.mock.calls).toEqual([[{ timerStartedAt: 1000 }]]);
});

test("GET の応答を待つ間に timer_changed が届いたら、遅れて届いた応答で巻き戻さない", async () => {
  const get = deferred();
  const onChange = vi.fn();
  const sync = new TimerSync(() => get.promise, onChange);
  const loading = sync.load();
  sync.receive({ timerStartedAt: null });
  get.resolve({ timerStartedAt: 1000 });
  await loading;
  expect(onChange.mock.calls).toEqual([[{ timerStartedAt: null }]]);
});

test("GET が重なって、あとから送った GET の応答が先に届いたら、前の GET の応答は使わない", async () => {
  const first = deferred();
  const second = deferred();
  const onChange = vi.fn();
  const fetchTimer = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const sync = new TimerSync(fetchTimer, onChange);
  const loadings = [sync.load(), sync.load()];
  second.resolve({ timerStartedAt: 2000 });
  first.resolve({ timerStartedAt: 1000 });
  await Promise.all(loadings);
  expect(onChange.mock.calls).toEqual([[{ timerStartedAt: 2000 }]]);
});

test("あとから送った GET が失敗しても、前の GET の応答を使う", async () => {
  const first = deferred();
  const onChange = vi.fn();
  const fetchTimer = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockRejectedValueOnce(new Error("failed"));
  const sync = new TimerSync(fetchTimer, onChange);
  const loading = sync.load();
  await expect(sync.load()).rejects.toThrow("failed");
  first.resolve({ timerStartedAt: 1000 });
  await loading;
  expect(onChange.mock.calls).toEqual([[{ timerStartedAt: 1000 }]]);
});
