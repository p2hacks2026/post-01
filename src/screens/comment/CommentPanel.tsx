import type { Exclamation } from "@shared/exclamation";
import { Fragment, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { buildCommentFeed } from "./comment-feed";
import { CommentItem } from "./CommentItem";
import { useFollowBottom } from "./useFollowBottom";

type CommentPanelProps = {
  // 発表のすべての「！」。文章のないものは、区切りを決めるのにだけ使う
  exclamations: readonly Exclamation[];
  // true の間は、新しいコメントが来てもいちばん下へ動かさない
  autoScrollPaused: boolean;
  // コメントの文章の下に出す、リアクションの行
  renderReactions: (exclamationId: string) => ReactNode;
  // 値が増えるたびに、さかのぼっていてもコメント欄をいちばん下へ動かす
  scrollToBottomTrigger?: number;
  // コメントの一覧の下に置く入力欄
  footer?: ReactNode;
};

// コメント画面の右のコメント欄のパネル
export function CommentPanel({
  exclamations,
  autoScrollPaused,
  renderReactions,
  scrollToBottomTrigger = 0,
  footer,
}: CommentPanelProps) {
  const feed = useMemo(() => buildCommentFeed(exclamations), [exclamations]);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { handleScroll, hasUnseen, scrollToBottom } = useFollowBottom(
    scrollerRef,
    feed.length,
    autoScrollPaused,
  );
  const previousTriggerRef = useRef(scrollToBottomTrigger);

  useLayoutEffect(() => {
    if (scrollToBottomTrigger <= previousTriggerRef.current) return;
    previousTriggerRef.current = scrollToBottomTrigger;
    scrollToBottom();
  }, [scrollToBottomTrigger, scrollToBottom]);

  return (
    <aside
      aria-labelledby="comment-panel-heading"
      className="flex w-92 shrink-0 flex-col gap-3 rounded-xl bg-dark-surface px-4 pt-3.5 pb-3"
    >
      <h2 id="comment-panel-heading" className="text-sm font-bold text-dark-text">
        コメント
      </h2>
      <div className="relative min-h-0 flex-1">
        <div ref={scrollerRef} onScroll={handleScroll} className="h-full overflow-y-auto">
          <ol className="flex min-h-full flex-col justify-end gap-3.5">
            {feed.map(({ exclamation, dividerBefore, slideTag }) => (
              <Fragment key={exclamation.id}>
                {dividerBefore !== null && (
                  <li className="flex items-center gap-2 text-xs text-light-text-placeholder">
                    <span aria-hidden="true" className="h-px flex-1 bg-[#4a4a52]" />
                    スライド {dividerBefore}
                    <span aria-hidden="true" className="h-px flex-1 bg-[#4a4a52]" />
                  </li>
                )}
                <li>
                  <CommentItem
                    exclamation={exclamation}
                    slideTag={slideTag}
                    reactions={renderReactions(exclamation.id)}
                  />
                </li>
              </Fragment>
            ))}
          </ol>
        </div>
        {hasUnseen && (
          <button
            type="button"
            aria-label="いちばん下へ移動"
            onClick={() => scrollToBottom("smooth")}
            className="absolute bottom-0 left-1/2 flex size-8 -translate-x-1/2 items-center justify-center rounded-full bg-dark-text text-dark-bg shadow-[0_0_16px_rgb(0_0_0/0.25)]"
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5">
              <path
                d="M10 4v12M4.5 10.5 10 16l5.5-5.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
      {footer}
    </aside>
  );
}
