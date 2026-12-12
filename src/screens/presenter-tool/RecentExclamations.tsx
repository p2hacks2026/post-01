import type { Exclamation } from "@shared/exclamation";
import { getExclamationKind } from "@shared/exclamation-kinds";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";

// presentationTime は、起点から送信時刻までの「分:秒」か「開始前」
export type RecentExclamation = Pick<Exclamation, "id" | "slideNumber" | "kind" | "username"> & {
  text: string;
  presentationTime: string;
};

export function RecentExclamations({ items }: { items: readonly RecentExclamation[] }) {
  return (
    <section
      aria-label="みんなの新着！"
      className="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl border border-base-bg bg-dark-surface p-4"
    >
      <h2 className="font-noto text-xs leading-[1.18] font-bold">みんなの新着！</h2>
      {items.length === 0 && <p className="text-sm text-dark-text/60">「！」はまだありません</p>}
      <ul className="flex min-h-0 flex-col gap-4 overflow-y-auto pb-0.5">
        {items.map((item) => {
          const kind = getExclamationKind(item.kind);
          return (
            <li key={item.id} className="flex items-center gap-3">
              <img
                src={EXCLAMATION_KIND_ICONS[kind.id]}
                alt={kind.name}
                title={kind.name}
                className="size-9 shrink-0"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1 leading-4">
                  <span
                    className="text-[11px] tracking-[0.05em] wrap-anywhere"
                    style={{ color: kind.color }}
                  >
                    {item.username?.trim() || "匿名"}
                  </span>
                  <span
                    className="text-[8px] leading-none tracking-[0.05em] whitespace-nowrap tabular-nums"
                    style={{ color: kind.color }}
                  >
                    {item.presentationTime}
                  </span>
                  <span className="inline-flex shrink-0 items-center rounded-full border border-base-bg bg-dark-bg px-1.5 py-0.5 text-[10px] leading-none tracking-[0.04em] whitespace-nowrap text-dark-text/75 tabular-nums">
                    {`${item.slideNumber}枚目`}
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
