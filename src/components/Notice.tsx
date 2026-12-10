import { type ReactNode, useEffect, useState } from "react";

const NOTICE_DISPLAY_MS = 5000;

export function Notice({ children }: { children: ReactNode }) {
  return (
    <output className="fixed top-6 left-1/2 z-50 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-lg border border-dark-border bg-dark-surface px-4 py-2.5 text-sm font-bold text-dark-text antialiased">
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary" />
      {children}
    </output>
  );
}

// 渡した文言を5秒持ち、そのあと null に戻す
export function useNoticeMessage(): [string | null, (message: string | null) => void] {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (message === null) return;
    const timeout = window.setTimeout(() => setMessage(null), NOTICE_DISPLAY_MS);
    return () => window.clearTimeout(timeout);
  }, [message]);
  return [message, setMessage];
}
