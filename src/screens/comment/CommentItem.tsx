import { hasPosition, usernameOrGuest, type Exclamation } from "@shared/exclamation";
import type { ReactNode } from "react";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { formatClockTime } from "./comment-feed";

type CommentItemProps = {
  exclamation: Exclamation & { text: string };
  // 文章の下に出す、コメントに付いたリアクションの行
  reactions?: ReactNode;
  highlighted?: boolean;
  onHoverChange?: (hovered: boolean) => void;
};

// コメント欄のコメント1件。自分のコメントも同じ見た目で出す
export function CommentItem({
  exclamation,
  reactions,
  highlighted = false,
  onHoverChange,
}: CommentItemProps) {
  const positioned = hasPosition(exclamation);
  return (
    <div
      data-highlighted={(positioned && highlighted) || undefined}
      onPointerEnter={positioned ? () => onHoverChange?.(true) : undefined}
      onPointerLeave={positioned ? () => onHoverChange?.(false) : undefined}
      className="relative isolate flex gap-2 data-highlighted:before:pointer-events-none data-highlighted:before:absolute data-highlighted:before:-inset-1.5 data-highlighted:before:-z-1 data-highlighted:before:rounded-lg data-highlighted:before:bg-dark-surface-hover"
    >
      <img src={EXCLAMATION_KIND_ICONS[exclamation.kind]} alt="" className="size-8 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div>
          <p className="flex items-center gap-1 font-bold">
            <span className="truncate text-[10px] leading-3 text-light-text-placeholder">
              {usernameOrGuest(exclamation.username)}
            </span>
            <time
              dateTime={new Date(exclamation.sentAt).toISOString()}
              className="shrink-0 text-[8px] leading-2.5 text-dark-text-muted"
            >
              {formatClockTime(exclamation.sentAt)}
            </time>
          </p>
          <p className="text-sm leading-5 wrap-anywhere whitespace-pre-wrap text-dark-text">
            {exclamation.text}
          </p>
        </div>
        {reactions}
      </div>
    </div>
  );
}
