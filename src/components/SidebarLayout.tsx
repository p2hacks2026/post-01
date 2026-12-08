import { useState, type ReactNode } from "react";

const SIDEBAR_MIN_WIDTH = 200;
const SIDEBAR_MAX_WIDTH = 480;
const SIDEBAR_KEY_STEP = 16;

function clampSidebarWidth(width: number) {
  return Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width));
}

export function SidebarLayout({
  sidebar,
  contentClassName,
  children,
}: {
  sidebar?: ReactNode;
  // 右側は縦にスクロールする要素そのもの。余白と背景は画面ごとに違うので、ここで渡す
  contentClassName: string;
  children: ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(280);

  return (
    <main className="flex h-dvh bg-light-bg text-light-text">
      <div
        className="relative flex shrink-0 flex-col border-r border-primary"
        style={{ width: sidebarWidth }}
      >
        <div className="flex h-16 shrink-0 items-center border-b border-primary px-6" />
        <div className="flex-1 overflow-y-auto">{sidebar}</div>
        <div
          // hr は lint が操作できない要素として扱い、tabIndex とハンドラーを付けられない
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
          role="separator"
          aria-orientation="vertical"
          aria-label="スライドの一覧の幅"
          aria-valuenow={sidebarWidth}
          aria-valuemin={SIDEBAR_MIN_WIDTH}
          aria-valuemax={SIDEBAR_MAX_WIDTH}
          tabIndex={0}
          className="absolute inset-y-0 -right-2 z-10 flex w-4 cursor-col-resize touch-none items-center justify-between"
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={(event) => {
            // 左の列は画面の左端から始まるので、ポインターの x がそのまま列の幅になる
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              setSidebarWidth(clampSidebarWidth(event.clientX));
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              setSidebarWidth((width) => clampSidebarWidth(width - SIDEBAR_KEY_STEP));
            } else if (event.key === "ArrowRight") {
              setSidebarWidth((width) => clampSidebarWidth(width + SIDEBAR_KEY_STEP));
            }
          }}
        >
          <span className="h-11 w-1 bg-light-border" />
          <span className="h-11 w-1 bg-light-border" />
        </div>
      </div>
      <div className={`min-w-0 flex-1 overflow-y-auto ${contentClassName}`}>{children}</div>
    </main>
  );
}
