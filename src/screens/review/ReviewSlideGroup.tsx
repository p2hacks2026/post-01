import { formatElapsedTime } from "../../features/review/formatElapsedTime";
import type { Exclamation } from "./mock/exclamation";
import {
  EXCLAMATION_KINDS,
  type ExclamationKind,
  type ExclamationKindId,
} from "./mock/exclamation-kinds";

const KIND_BY_ID = Object.fromEntries(EXCLAMATION_KINDS.map((kind) => [kind.id, kind])) as Record<
  ExclamationKindId,
  ExclamationKind
>;

export function ReviewSlideGroup({
  imageUrl,
  slideNumber,
  exclamations,
  timeOrigin,
}: {
  imageUrl: string;
  slideNumber: number;
  exclamations: Exclamation[];
  timeOrigin: number;
}) {
  // toSorted は安定なので、送信時刻が同じ「！」は受け取った順のまま並ぶ
  const sortedExclamations = exclamations.toSorted((a, b) => a.sentAt - b.sentAt);

  return (
    <div>
      <p className="text-sm text-light-text-muted">{slideNumber}</p>
      <div className="relative aspect-video">
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          className="size-full bg-neutral-200 object-contain"
        />
        {/* スライド上の「！」を置く層。位置は画像の左上を (0, 0)、右下を (1, 1) とする割合なので、画像と同じ大きさにする */}
        <div className="absolute inset-0" />
      </div>
      <div className="mt-4 rounded-lg bg-light-bg">
        {sortedExclamations.length === 0 ? (
          <p className="px-4 py-3 text-sm text-light-text-muted">
            このスライドに「！」はありません
          </p>
        ) : (
          <ol className="divide-y divide-light-border">
            {sortedExclamations.map((exclamation) => {
              const kind = KIND_BY_ID[exclamation.kind];
              return (
                <li key={exclamation.id} className="flex min-h-12 items-center gap-4 px-4 py-3">
                  <span className="flex shrink-0 items-center gap-2 text-sm text-light-text-muted">
                    <span className="size-3 rounded-full" style={{ backgroundColor: kind.color }} />
                    {kind.name}
                  </span>
                  <p className="min-w-0 flex-1 wrap-break-word text-light-text">
                    {exclamation.text}
                  </p>
                  <span className="shrink-0 text-sm text-light-text-muted">
                    {exclamation.username ?? "匿名"}
                  </span>
                  <span className="shrink-0 text-right text-sm text-light-text-muted tabular-nums">
                    {formatElapsedTime(exclamation.sentAt, timeOrigin)}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
