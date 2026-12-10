import type { ReactNode } from "react";

export const NOTICE_DISPLAY_MS = 5000;

export function Notice({ children }: { children: ReactNode }) {
  return (
    <output className="fixed top-6 left-1/2 z-50 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-lg border border-dark-border bg-dark-surface px-4 py-2.5 text-sm font-bold text-dark-text antialiased">
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary" />
      {children}
    </output>
  );
}
