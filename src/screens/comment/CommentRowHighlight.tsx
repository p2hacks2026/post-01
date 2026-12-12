import type { ReactNode } from "react";

// コメント欄の強調背景（Figma: dark/surface-hover, inset -6px, rounded 8px）。
// 外側にはみ出して描き、キャラクター・文章・リアクションチップの位置を動かさない
export const COMMENT_ROW_HIGHLIGHT_BACKDROP_CLASS =
  "pointer-events-none absolute -inset-1.5 rounded-lg bg-dark-surface-hover";

type CommentRowHighlightProps = {
  // 位置つきのコメントのとき true。位置なしのコメントはホバーしても強調しない
  positioned: boolean;
  highlighted: boolean;
  onHoverChange?: (hovered: boolean) => void;
  className?: string;
  children: ReactNode;
};

// コメント欄の1件分の外枠に強調背景とホバー検知だけを付ける薄いラッパー。
// リアクション行（#324）には触れず、画面外のコメントを自動でスクロールもしない
export function CommentRowHighlight({
  positioned,
  highlighted,
  onHoverChange,
  className,
  children,
}: CommentRowHighlightProps) {
  const active = positioned && highlighted;

  return (
    <div
      data-highlighted={active ? "true" : undefined}
      onPointerEnter={positioned && onHoverChange ? () => onHoverChange(true) : undefined}
      onPointerLeave={positioned && onHoverChange ? () => onHoverChange(false) : undefined}
      className={`relative w-full ${className ?? ""}`}
    >
      {active && <div aria-hidden="true" className={COMMENT_ROW_HIGHLIGHT_BACKDROP_CLASS} />}
      <div className="relative">{children}</div>
    </div>
  );
}
