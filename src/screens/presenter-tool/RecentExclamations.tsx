import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS } from "@shared/exclamation-kinds";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";

// presentationTime は、起点から送信時刻までの「分:秒」か「開始前」
export type RecentExclamation = Pick<
  Exclamation,
  "id" | "slideNumber" | "kind" | "text" | "username"
> & {
  presentationTime: string;
};

export function RecentExclamations({ items }: { items: readonly RecentExclamation[] }) {
  return (
    <section
      aria-label="みんなの新着！"
      className="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl border border-base-bg bg-dark-surface p-4"
    >
      <h2 className="font-noto text-xs leading-[1.18] font-bold">みんなの新着！</h2>
      {/* TODO: 0件のときの見た目は Figma にないので、仮に見出しだけを出している。デザインが決まったら合わせる。 */}
      {/* TODO: 領域に収まらない場合のデザインが決まったら、一覧内のスクロールを見直す。 */}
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
              {item.text?.trim() && (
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
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
