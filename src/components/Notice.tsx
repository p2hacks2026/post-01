import { Toast } from "@base-ui/react/toast";
import { type ReactNode, useEffect, useMemo } from "react";

const NOTICE_DISPLAY_MS = 5000;

// Base UI のタイマーはウィンドウから離れている間とポインターを載せている間に止まるので、5秒は自分で数える
const hideTimers = new Map<string, number>();

// 一度に1つだけ出し、新しい知らせが消えると前の知らせに戻す
export function NoticeProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider limit={1}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          aria-label="知らせ"
          className="pointer-events-none fixed inset-x-0 top-6 z-50 grid justify-items-center px-4"
        >
          <NoticeList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function NoticeList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    // 閉じる操作は置かないので、スワイプでも閉じない
    <Toast.Root
      key={toast.id}
      toast={toast}
      swipeDirection={[]}
      className="pointer-events-auto col-start-1 row-start-1 flex w-max max-w-full items-center gap-2.5 rounded-lg border border-dark-border bg-dark-surface px-4 py-2.5 text-sm font-bold text-dark-text antialiased transition-[opacity,translate] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary data-ending-style:-translate-y-2 data-ending-style:opacity-0 data-limited:hidden data-starting-style:-translate-y-2 data-starting-style:opacity-0 motion-reduce:transition-none"
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary" />
      <Toast.Title render={<p />} />
    </Toast.Root>
  ));
}

// show で出した知らせは5秒で消える。同じ文言をもう一度出すと、並べずに5秒を数え直す
export function useNotice() {
  const { add, close } = Toast.useToastManager();
  return useMemo(() => {
    const hide = (message: string) => {
      window.clearTimeout(hideTimers.get(message));
      hideTimers.delete(message);
      close(message);
    };
    const show = (message: string) => {
      add({ id: message, title: message, timeout: 0 });
      window.clearTimeout(hideTimers.get(message));
      hideTimers.set(
        message,
        window.setTimeout(() => hide(message), NOTICE_DISPLAY_MS),
      );
    };
    return { show, hide };
  }, [add, close]);
}

// message を渡している間は消さずに出し続け、null にすると消す
export function usePersistentNotice(message: string | null) {
  const { add, close } = Toast.useToastManager();
  useEffect(() => {
    if (message === null) return;
    const id = add({ title: message, timeout: 0 });
    return () => close(id);
  }, [message, add, close]);
}
