import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS } from "@shared/exclamation-kinds";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";

// presentationTime は、起点から送信時刻までの「分:秒」か「開始前」
export type RecentExclamation = Pick<Exclamation, "id" | "slideNumber" | "kind" | "username"> & {
  text: string;
  presentationTime: string;
};

const SKELETON_ROWS = [
  { id: "first", metaWidth: "w-20", textWidth: "w-3/4" },
  { id: "second", metaWidth: "w-16", textWidth: "w-5/6" },
  { id: "third", metaWidth: "w-18", textWidth: "w-3/5" },
] as const;

function RecentExclamationsSkeleton() {
  return (
    <output aria-label="「！」を読み込み中" className="flex min-h-0 flex-col gap-4 overflow-hidden">
      {SKELETON_ROWS.map((row) => (
        <div
          key={row.id}
          aria-hidden="true"
          className="flex animate-pulse items-center gap-3 motion-reduce:animate-none"
        >
          <div className="size-9 shrink-0 rounded-md bg-dark-text/10" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className={`h-2.5 rounded bg-dark-text/10 ${row.metaWidth}`} />
            <div className={`h-4.5 rounded bg-dark-text/10 ${row.textWidth}`} />
          </div>
        </div>
      ))}
    </output>
  );
}

export function RecentExclamations({
  items,
  loading,
}: {
  items: readonly RecentExclamation[];
  loading: boolean;
}) {
  return (
    <section
      aria-label="みんなの新着！"
      aria-busy={loading || undefined}
      className="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl border border-base-bg bg-dark-surface p-4"
    >
      <h2 className="font-noto text-xs leading-[1.18] font-bold">みんなの新着！</h2>
      {loading && items.length === 0 ? (
        <RecentExclamationsSkeleton />
      ) : (
        items.length === 0 && <p className="text-sm text-dark-text/60">「！」はまだありません</p>
      )}
      <ul className="flex min-h-0 flex-col gap-4 overflow-y-auto">
        {items.map((item) => {
          const kind = EXCLAMATION_KINDS.find((kind) => kind.id === item.kind)!;
          return (
            <li key={item.id} className="flex items-center gap-3">
              <img
                src={EXCLAMATION_KIND_ICONS[kind.id]}
                alt={kind.name}
                title={kind.name}
                className="size-9 shrink-0"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <div
                  className="flex flex-wrap items-baseline gap-x-1.5 leading-3"
                  style={{ color: kind.color }}
                >
                  <span className="text-[11px] tracking-[0.05em] wrap-anywhere">
                    {item.username?.trim() || "匿名"}
                  </span>
                  <span className="text-[8px] leading-none tracking-[0.05em]">
                    {item.presentationTime}
                  </span>
                  {/* TODO(#205): スライド番号の見た目が決まるまで、仮にプレゼン時間と同じ大きさで後ろに出す */}
                  <span className="text-[8px] leading-none tracking-[0.05em]">
                    {item.slideNumber}枚目
                  </span>
                </div>
                <p className="text-lg leading-5 font-bold tracking-widest wrap-anywhere">
                  {item.text}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
