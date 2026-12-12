type PositionedCommentBubbleProps = {
  // 吹き出しを、指す相手の右と左のどちらに出すか
  side: "right" | "left";
  text: string;
};

// スライドの上に出す、位置つきのコメントの文章。小さな三角が指す相手の側を向く
export function PositionedCommentBubble({ side, text }: PositionedCommentBubbleProps) {
  return (
    <p className="relative w-max max-w-[242px] rounded-lg border border-dark-border bg-dark-surface px-3 py-[7px] text-sm leading-[21px] font-bold wrap-anywhere text-dark-text shadow-[0_2px_8px_rgb(0_0_0/0.28)]">
      {text}
      <svg
        aria-hidden="true"
        width="7"
        height="12"
        viewBox="0 0 7 12"
        className={`absolute top-1/2 -translate-y-1/2 fill-dark-surface ${side === "right" ? "-left-[7px]" : "-right-[7px] rotate-180"}`}
      >
        <path d="M7 0V12L0 6L7 0Z" />
      </svg>
    </p>
  );
}
