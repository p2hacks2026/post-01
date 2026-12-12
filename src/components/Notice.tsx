import { Toast } from "@base-ui/react/toast";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo } from "react";
import { visibleNoticeIds } from "./notice-visibility";

const NOTICE_DISPLAY_MS = 5000;

type NoticeData = { order: number; hidesOthers: boolean };

let lastOrder = 0;
function noticeData(hidesOthers: boolean): NoticeData {
  lastOrder += 1;
  return { order: lastOrder, hidesOthers };
}

// Base UI のタイマーはウィンドウから離れている間とポインターを載せている間に止まるので、5秒は自分で数える
const hideTimers = new Map<string, number>();

// どの知らせを見せるかは NoticeList で決めるので、Base UI の上限では隠さない
export function NoticeProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider limit={Number.POSITIVE_INFINITY}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          data-notice-viewport
          aria-label="知らせ"
          className="pointer-events-none fixed inset-x-0 top-6 z-50 grid justify-items-center px-4"
        >
          <NoticeList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

// 閉じる操作は置かないので、Escape でも閉じない
function keepOpenOnEscape(
  event: KeyboardEvent<HTMLDivElement> & { preventBaseUIHandler: () => void },
) {
  if (event.key === "Escape") event.preventBaseUIHandler();
}

function NoticeList() {
  const { toasts } = Toast.useToastManager<NoticeData>();
  const visible = visibleNoticeIds(
    toasts.map((toast) => ({
      id: toast.id,
      order: toast.data?.order ?? 0,
      hidesOthers: toast.data?.hidesOthers ?? false,
      ending: toast.transitionStatus === "ending",
    })),
  );
  return toasts.map((toast) => (
    // 閉じる操作は置かないので、スワイプでも閉じない
    <Toast.Root
      key={toast.id}
      toast={toast}
      swipeDirection={[]}
      onKeyDown={keepOpenOnEscape}
      className={`pointer-events-auto col-start-1 row-start-1 w-max max-w-full items-center gap-2.5 rounded-lg border border-dark-border bg-dark-surface px-4 py-2.5 text-sm font-bold text-dark-text antialiased transition-[opacity,translate] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary data-ending-style:-translate-y-2 data-ending-style:opacity-0 data-starting-style:-translate-y-2 data-starting-style:opacity-0 motion-reduce:transition-none ${visible.has(toast.id) ? "flex" : "hidden"}`}
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary" />
      <Toast.Title render={<p />} />
    </Toast.Root>
  ));
}

// show で出した知らせは5秒で消える。同じ文言をもう一度出すと、並べずに前に出し、5秒を数え直す
export function useNotice() {
  const { add, close } = Toast.useToastManager<NoticeData>();
  return useMemo(() => {
    const hide = (message: string) => {
      window.clearTimeout(hideTimers.get(message));
      hideTimers.delete(message);
      close(message);
    };
    const show = (message: string) => {
      add({ id: message, title: message, timeout: 0, data: noticeData(false) });
      window.clearTimeout(hideTimers.get(message));
      hideTimers.set(
        message,
        window.setTimeout(() => hide(message), NOTICE_DISPLAY_MS),
      );
    };
    return { show, hide };
  }, [add, close]);
}

// message を渡している間は消さずに出し続け、null にすると消す。hidesOthers の知らせが出ている間は、ほかの知らせを隠す
export function usePersistentNotice(message: string | null, { hidesOthers = false } = {}) {
  const { add, close } = Toast.useToastManager<NoticeData>();
  useEffect(() => {
    if (message === null) return;
    const id = add({ title: message, timeout: 0, data: noticeData(hidesOthers) });
    return () => close(id);
  }, [message, hidesOthers, add, close]);
}
