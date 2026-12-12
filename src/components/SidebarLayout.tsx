import { cva, type VariantProps } from "class-variance-authority";
import { type ReactNode, type Ref, useState } from "react";

const SIDEBAR_MIN_WIDTH = 200;
const SIDEBAR_MAX_WIDTH = 480;
const SIDEBAR_KEY_STEP = 16;

function clampSidebarWidth(width: number) {
  return Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width));
}

const layout = cva("flex h-dvh", {
  variants: {
    tone: { light: "bg-light-bg text-light-text", dark: "bg-dark-bg text-dark-text" },
  },
});

const sidebarColumn = cva("relative flex shrink-0 flex-col border-primary", {
  variants: { tone: { light: "border-r", dark: "border-r-2" } },
});

// 左右の余白と中の間は画面ごとに違うので、header に渡す中身の側で付ける
const sidebarHeader = cva("flex shrink-0 items-center border-primary", {
  variants: {
    tone: { light: "border-b", dark: "border-b-2" },
    headerSize: { regular: "h-16", tall: "h-18" },
  },
});

const handleBar = cva("h-11 w-1", {
  variants: { tone: { light: "bg-light-border", dark: "bg-dark-border" } },
});

type Tone = NonNullable<VariantProps<typeof layout>["tone"]>;
type HeaderSize = NonNullable<VariantProps<typeof sidebarHeader>["headerSize"]>;

export function SidebarLayout({
  tone,
  headerSize,
  initialSidebarWidth,
  header,
  sidebar,
  sidebarRef,
  sidebarFooter,
  contentClassName,
  children,
}: {
  tone: Tone;
  headerSize: HeaderSize;
  initialSidebarWidth: number;
  header?: ReactNode;
  sidebar: ReactNode;
  // 左の列のスクロール位置を読み書きする画面だけが渡す
  sidebarRef?: Ref<HTMLDivElement>;
  // 左の列の下に、スクロールさせずに置く
  sidebarFooter?: ReactNode;
  contentClassName: string;
  children: ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(initialSidebarWidth);

  return (
    <main className={layout({ tone })}>
      <div className={sidebarColumn({ tone })} style={{ width: sidebarWidth }}>
        <div className={sidebarHeader({ tone, headerSize })}>{header}</div>
        {/* 境目の左の棒と重ならないよう、スクロールバーを棒より内側に出す */}
        <div ref={sidebarRef} className="mr-2 flex-1 overflow-y-auto">
          {sidebar}
        </div>
        {sidebarFooter}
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
          <span className={handleBar({ tone })} />
          <span className={handleBar({ tone })} />
        </div>
      </div>
      <div className={`flex-1 overflow-y-auto ${contentClassName}`}>{children}</div>
    </main>
  );
}
