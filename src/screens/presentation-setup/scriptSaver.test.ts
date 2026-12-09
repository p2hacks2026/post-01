import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createScriptSaver } from "./scriptSaver";

const DELAY = 1000;

type Save = (slideIndex: number, script: string) => Promise<void>;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup(save = vi.fn<Save>(() => Promise.resolve())) {
  const onFailedChange = vi.fn();
  return {
    save,
    onFailedChange,
    saver: createScriptSaver({ save, delayMs: DELAY, onFailedChange }),
  };
}

test("入力が止まってから最新の台本を1回だけ保存する", async () => {
  const { save, saver } = setup();
  saver.change(0, "a");
  await vi.advanceTimersByTimeAsync(DELAY - 1);
  saver.change(0, "ab");
  await vi.advanceTimersByTimeAsync(DELAY - 1);
  expect(save).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(save.mock.calls).toEqual([[0, "ab"]]);
});

test("保存する前にほかのスライドの台本を書いても、それぞれのスライドに保存する", async () => {
  const { save, saver } = setup();
  saver.change(0, "1枚目");
  saver.change(1, "2枚目");
  await vi.advanceTimersByTimeAsync(DELAY);
  expect(save.mock.calls).toEqual([
    [0, "1枚目"],
    [1, "2枚目"],
  ]);
});

test("保存の途中で書き換えると、前の保存が終わってから新しい台本を送る", async () => {
  let finish = () => {};
  const save = vi
    .fn<Save>(() => Promise.resolve())
    .mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)));
  const { saver } = setup(save);
  saver.change(0, "古い");
  await vi.advanceTimersByTimeAsync(DELAY);
  saver.change(0, "新しい");
  await vi.advanceTimersByTimeAsync(DELAY);
  expect(save).toHaveBeenCalledTimes(1);
  finish();
  await vi.advanceTimersByTimeAsync(0);
  expect(save.mock.calls).toEqual([
    [0, "古い"],
    [0, "新しい"],
  ]);
});

test("保存に失敗すると失敗を知らせ、次の保存が成功すると取り消す", async () => {
  const save = vi.fn<Save>(() => Promise.resolve()).mockRejectedValueOnce(new Error("failed"));
  const { saver, onFailedChange } = setup(save);
  saver.change(0, "a");
  await vi.advanceTimersByTimeAsync(DELAY);
  expect(onFailedChange.mock.calls).toEqual([[true]]);
  saver.change(0, "ab");
  await vi.advanceTimersByTimeAsync(DELAY);
  expect(onFailedChange.mock.calls).toEqual([[true], [false]]);
});

test("flush は待っている台本をすぐに送り、保存できたら true を返す", async () => {
  const { save, saver } = setup();
  saver.change(2, "c");
  expect(await saver.flush()).toBe(true);
  expect(save.mock.calls).toEqual([[2, "c"]]);
});

test("失敗した台本は flush でもう一度送り、また失敗すると false を返す", async () => {
  const save = vi.fn<Save>(() => Promise.reject(new Error("failed")));
  const { saver } = setup(save);
  saver.change(0, "a");
  await vi.advanceTimersByTimeAsync(DELAY);
  expect(await saver.flush()).toBe(false);
  expect(save.mock.calls).toEqual([
    [0, "a"],
    [0, "a"],
  ]);
});
