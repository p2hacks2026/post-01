import { useState } from "react";

const LEFT_COLUMN_MIN_WIDTH = 200;
const LEFT_COLUMN_MAX_WIDTH = 480;
const LEFT_COLUMN_KEY_STEP = 16;

function clampLeftColumnWidth(width: number) {
  return Math.min(LEFT_COLUMN_MAX_WIDTH, Math.max(LEFT_COLUMN_MIN_WIDTH, width));
}

export function PresentationSetupScreen() {
  const [leftColumnWidth, setLeftColumnWidth] = useState(280);

  return (
    <main className="flex h-dvh bg-light-bg text-light-text">
      <div
        className="relative flex shrink-0 flex-col border-r border-primary"
        style={{ width: leftColumnWidth }}
      >
        <div className="flex h-16 shrink-0 items-center border-b border-primary px-6" />
        <div className="flex-1 overflow-y-auto" />
        <div
          // hr は lint が操作できない要素として扱い、tabIndex とハンドラーを付けられない
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
          role="separator"
          aria-orientation="vertical"
          aria-label="スライドの一覧の幅"
          aria-valuenow={leftColumnWidth}
          aria-valuemin={LEFT_COLUMN_MIN_WIDTH}
          aria-valuemax={LEFT_COLUMN_MAX_WIDTH}
          tabIndex={0}
          className="absolute inset-y-0 -right-2 z-10 flex w-4 cursor-col-resize touch-none items-center justify-between"
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={(event) => {
            // 左の列は画面の左端から始まるので、ポインターの x がそのまま列の幅になる
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              setLeftColumnWidth(clampLeftColumnWidth(event.clientX));
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              setLeftColumnWidth((width) => clampLeftColumnWidth(width - LEFT_COLUMN_KEY_STEP));
            } else if (event.key === "ArrowRight") {
              setLeftColumnWidth((width) => clampLeftColumnWidth(width + LEFT_COLUMN_KEY_STEP));
            }
          }}
        >
          <span className="h-11 w-1 bg-light-border" />
          <span className="h-11 w-1 bg-light-border" />
        </div>
      </div>
      <div className="flex flex-1 overflow-y-auto p-12">
        {/* justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない */}
        <div className="m-auto flex w-full max-w-5xl flex-col gap-8">
          {/* PDF を取り込む前とあとで下の行が動かないよう、中身がなくても 16:9 の高さを取る */}
          <div className="aspect-video" />
          <div className="flex gap-10">
            <div className="h-40 min-w-0 flex-1 rounded-lg bg-neutral-200" />
            <div className="size-40 shrink-0" />
          </div>
        </div>
      </div>
    </main>
  );
}
