export type Throttle<T> = {
  push: (value: T) => void;
  cancel: () => void;
};

// 届いた値を、前に渡してから intervalMs たつまでまとめ、最後の値だけを渡す。
// 前に渡してから intervalMs 以上たって届いた値はすぐに渡す。
export function createThrottle<T>(intervalMs: number, emit: (value: T) => void): Throttle<T> {
  let lastEmittedAt = Number.NEGATIVE_INFINITY;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: { value: T } | undefined;

  const flush = () => {
    timer = undefined;
    if (!pending) return;
    const { value } = pending;
    pending = undefined;
    lastEmittedAt = Date.now();
    emit(value);
  };

  return {
    push(value) {
      pending = { value };
      if (timer !== undefined) return;
      const wait = lastEmittedAt + intervalMs - Date.now();
      if (wait <= 0) flush();
      else timer = setTimeout(flush, wait);
    },
    cancel() {
      clearTimeout(timer);
      timer = undefined;
      pending = undefined;
    },
  };
}
