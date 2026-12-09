import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createThrottle } from "./throttle";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function setup() {
  const emitted: number[] = [];
  const throttle = createThrottle<number>(1000, (value) => emitted.push(value));
  return { emitted, throttle };
}

describe("createThrottle", () => {
  test("最初の値はすぐに渡す", () => {
    const { emitted, throttle } = setup();
    throttle.push(1);
    expect(emitted).toEqual([1]);
  });

  test("前に渡してから1秒たつまでの値は、1秒たったときに最後の値だけを渡す", () => {
    const { emitted, throttle } = setup();
    throttle.push(1);
    vi.advanceTimersByTime(200);
    throttle.push(2);
    throttle.push(3);
    vi.advanceTimersByTime(799);
    expect(emitted).toEqual([1]);
    vi.advanceTimersByTime(1);
    expect(emitted).toEqual([1, 3]);
  });

  test("値が続けて届いても、渡すのは1秒に1回までにする", () => {
    const { emitted, throttle } = setup();
    for (let i = 1; i <= 30; i += 1) {
      throttle.push(i);
      vi.advanceTimersByTime(100);
    }
    vi.advanceTimersByTime(1000);
    expect(emitted).toEqual([1, 10, 20, 30]);
  });

  test("前に渡してから1秒以上たって届いた値はすぐに渡す", () => {
    const { emitted, throttle } = setup();
    throttle.push(1);
    vi.advanceTimersByTime(1500);
    throttle.push(2);
    expect(emitted).toEqual([1, 2]);
  });

  test("cancel のあとは待っている値を渡さない", () => {
    const { emitted, throttle } = setup();
    throttle.push(1);
    throttle.push(2);
    throttle.cancel();
    vi.advanceTimersByTime(1000);
    expect(emitted).toEqual([1]);
  });
});
