import { expect, test, vi } from "vitest";
import { EndPresentation } from "./end-presentation";

function deferredResponse() {
  let resolve!: (response: { status: number }) => void;
  const promise = new Promise<{ status: number }>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

test("成功したとき待ち表示を解かず、その後の重複呼び出しも無視する", async () => {
  const onPendingChange = vi.fn();
  const onBeforeSend = vi.fn();
  const send = vi.fn(async () => ({ status: 200 }));
  const onFailure = vi.fn();
  const controller = new EndPresentation(onPendingChange);

  await controller.run({ onBeforeSend, send, onFailure });
  await controller.run({ onBeforeSend, send, onFailure });

  expect(onPendingChange.mock.calls).toEqual([[true]]);
  expect(onBeforeSend).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledTimes(1);
  expect(onFailure).not.toHaveBeenCalled();
});

test("エラー応答のとき失敗を知らせて待ち表示を解除し、再試行できる", async () => {
  const onPendingChange = vi.fn();
  const onBeforeSend = vi.fn();
  const send = vi
    .fn<() => Promise<{ status: number }>>()
    .mockResolvedValueOnce({ status: 500 })
    .mockResolvedValueOnce({ status: 200 });
  const onFailure = vi.fn();
  const controller = new EndPresentation(onPendingChange);

  await controller.run({ onBeforeSend, send, onFailure });
  expect(onFailure).toHaveBeenCalledTimes(1);
  expect(onPendingChange.mock.calls).toEqual([[true], [false]]);

  await controller.run({ onBeforeSend, send, onFailure });
  expect(onFailure).toHaveBeenCalledTimes(1);
  expect(onPendingChange.mock.calls).toEqual([[true], [false], [true]]);
  expect(onBeforeSend).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenCalledTimes(2);
});

test("例外が起きたとき失敗を知らせて待ち表示を解除し、再試行できる", async () => {
  const onPendingChange = vi.fn();
  const send = vi
    .fn<() => Promise<{ status: number }>>()
    .mockRejectedValueOnce(new Error("network"))
    .mockResolvedValueOnce({ status: 200 });
  const onFailure = vi.fn();
  const controller = new EndPresentation(onPendingChange);

  await controller.run({ send, onFailure });
  expect(onFailure).toHaveBeenCalledTimes(1);
  expect(onPendingChange.mock.calls).toEqual([[true], [false]]);

  await controller.run({ send, onFailure });
  expect(onPendingChange.mock.calls).toEqual([[true], [false], [true]]);
  expect(send).toHaveBeenCalledTimes(2);
});

test("実行中に重ねて呼ばれたとき2回目を無視する", async () => {
  const onPendingChange = vi.fn();
  const response = deferredResponse();
  const send = vi.fn(() => response.promise);
  const onFailure = vi.fn();
  const controller = new EndPresentation(onPendingChange);

  const first = controller.run({ send, onFailure });
  const second = controller.run({ send, onFailure });
  response.resolve({ status: 200 });
  await Promise.all([first, second]);

  expect(send).toHaveBeenCalledTimes(1);
  expect(onPendingChange.mock.calls).toEqual([[true]]);
});
