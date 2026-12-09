import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ScriptAutosave } from "./script-autosave";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

test("入力直後に別のスライドを書き始めても、それぞれの番号に最後の台本を保存する", async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  const autosave = new ScriptAutosave(save, vi.fn());
  autosave.edit(1, "入力中");
  await vi.advanceTimersByTimeAsync(300);
  autosave.edit(1, "最初の台本\n2行目");
  await vi.advanceTimersByTimeAsync(100);
  autosave.edit(2, "次の台本");
  await vi.advanceTimersByTimeAsync(399);
  expect(save).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(save.mock.calls).toEqual([[1, "最初の台本\n2行目"]]);
  await vi.advanceTimersByTimeAsync(100);
  expect(save.mock.calls).toEqual([
    [1, "最初の台本\n2行目"],
    [2, "次の台本"],
  ]);
});

test("保存中のスライドに戻って書き直したときは、古い保存が終わってから新しい台本を送る", async () => {
  let finish!: () => void;
  const firstSave = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const save = vi.fn().mockResolvedValue(undefined).mockReturnValueOnce(firstSave);
  const autosave = new ScriptAutosave(save, vi.fn());
  autosave.edit(1, "元の台本");
  await vi.advanceTimersByTimeAsync(500);
  autosave.edit(2, "別の台本");
  autosave.edit(1, "");
  await vi.advanceTimersByTimeAsync(500);
  expect(save.mock.calls).toEqual([[1, "元の台本"]]);
  finish();
  expect(await autosave.flush()).toBe(true);
  expect(save.mock.calls).toEqual([
    [1, "元の台本"],
    [2, "別の台本"],
    [1, ""],
  ]);
});

test("台本の保存に失敗しても別のスライドの成功でエラーが消えず、開始前に再送できる", async () => {
  const save = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue(undefined);
  const onFailureChange = vi.fn();
  const autosave = new ScriptAutosave(save, onFailureChange);
  autosave.edit(1, "未保存の台本");
  autosave.edit(2, "別の台本");
  expect(await autosave.flush()).toBe(false);
  expect(onFailureChange).toHaveBeenLastCalledWith(true);
  expect(await autosave.flush()).toBe(true);
  expect(save.mock.calls).toEqual([
    [1, "未保存の台本"],
    [2, "別の台本"],
    [1, "未保存の台本"],
  ]);
  expect(onFailureChange).toHaveBeenLastCalledWith(false);
});
