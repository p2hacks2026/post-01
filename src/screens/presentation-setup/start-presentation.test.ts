import { expect, test, vi } from "vitest";
import { StartPresentation } from "./start-presentation";

function deferredResponse() {
  let resolve!: (response: { status: number }) => void;
  const promise = new Promise<{ status: number }>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

test("成功したとき待ち表示を解かず、その後の重複呼び出しも無視する", async () => {
  const onPendingChange = vi.fn();
  const openDisplay = vi.fn();
  const flushScripts = vi.fn(async () => true);
  const send = vi.fn(async () => ({ status: 200 }));
  const onFailure = vi.fn();
  const controller = new StartPresentation(onPendingChange);

  await controller.run({ openDisplay, flushScripts, send, onFailure });
  await controller.run({ openDisplay, flushScripts, send, onFailure });

  expect(onPendingChange.mock.calls).toEqual([[true]]);
  expect(openDisplay).toHaveBeenCalledTimes(1);
  expect(flushScripts).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledTimes(1);
  expect(onFailure).not.toHaveBeenCalled();
});

test("エラー応答のとき失敗を知らせて待ち表示を解除し、再試行できる", async () => {
  const onPendingChange = vi.fn();
  const openDisplay = vi.fn();
  const flushScripts = vi.fn(async () => true);
  const send = vi
    .fn<() => Promise<{ status: number }>>()
    .mockResolvedValueOnce({ status: 500 })
    .mockResolvedValueOnce({ status: 200 });
  const onFailure = vi.fn();
  const controller = new StartPresentation(onPendingChange);

  await controller.run({ openDisplay, flushScripts, send, onFailure });
  expect(onFailure).toHaveBeenCalledTimes(1);
  expect(onPendingChange.mock.calls).toEqual([[true], [false]]);

  await controller.run({ openDisplay, flushScripts, send, onFailure });
  expect(onFailure).toHaveBeenCalledTimes(1);
  expect(onPendingChange.mock.calls).toEqual([[true], [false], [true]]);
  expect(send).toHaveBeenCalledTimes(2);
});

test("例外が起きたとき失敗を知らせて待ち表示を解除し、再試行できる", async () => {
  const onPendingChange = vi.fn();
  const openDisplay = vi.fn();
  const flushScripts = vi.fn(async () => true);
  const send = vi
    .fn<() => Promise<{ status: number }>>()
    .mockRejectedValueOnce(new Error("network"))
    .mockResolvedValueOnce({ status: 200 });
  const onFailure = vi.fn();
  const controller = new StartPresentation(onPendingChange);

  await controller.run({ openDisplay, flushScripts, send, onFailure });
  expect(onFailure).toHaveBeenCalledTimes(1);
  expect(onPendingChange.mock.calls).toEqual([[true], [false]]);

  await controller.run({ openDisplay, flushScripts, send, onFailure });
  expect(onPendingChange.mock.calls).toEqual([[true], [false], [true]]);
  expect(send).toHaveBeenCalledTimes(2);
});

test("台本の保存に失敗したときリクエストを送らず待ち表示を解除し、再試行できる", async () => {
  const onPendingChange = vi.fn();
  const openDisplay = vi.fn();
  const flushScripts = vi
    .fn<() => Promise<boolean>>()
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  const send = vi.fn(async () => ({ status: 200 }));
  const onFailure = vi.fn();
  const controller = new StartPresentation(onPendingChange);

  await controller.run({ openDisplay, flushScripts, send, onFailure });
  expect(send).not.toHaveBeenCalled();
  expect(onFailure).not.toHaveBeenCalled();
  expect(onPendingChange.mock.calls).toEqual([[true], [false]]);

  await controller.run({ openDisplay, flushScripts, send, onFailure });
  expect(send).toHaveBeenCalledTimes(1);
  expect(onPendingChange.mock.calls).toEqual([[true], [false], [true]]);
});

test("実行中に重ねて呼ばれたとき2回目を無視する", async () => {
  const onPendingChange = vi.fn();
  const openDisplay = vi.fn();
  const flushScripts = vi.fn(async () => true);
  const response = deferredResponse();
  const send = vi.fn(() => response.promise);
  const onFailure = vi.fn();
  const controller = new StartPresentation(onPendingChange);

  const first = controller.run({ openDisplay, flushScripts, send, onFailure });
  const second = controller.run({ openDisplay, flushScripts, send, onFailure });
  response.resolve({ status: 200 });
  await Promise.all([first, second]);

  expect(openDisplay).toHaveBeenCalledTimes(1);
  expect(flushScripts).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledTimes(1);
  expect(onPendingChange.mock.calls).toEqual([[true]]);
});
