import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS } from "@shared/exclamation-kinds";
import { useLayoutEffect, useRef } from "react";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { rowMotions } from "./row-motions";

// presentationTime は、起点から送信時刻までの「分:秒」か「開始前」
export type RecentExclamation = Pick<Exclamation, "id" | "slideNumber" | "kind" | "username"> & {
  text: string;
  presentationTime: string;
};

const EASING = "cubic-bezier(.05, .7, .1, 1)";

export function RecentExclamations({ items }: { items: readonly RecentExclamation[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  const tops = useRef<Map<string, number>>(null);
  const moves = useRef(new Map<string, Animation>());
  const elements = useRef(new Map<string, HTMLLIElement>());

  useLayoutEffect(() => {
    const list = listRef.current!;
    const listTop = list.getBoundingClientRect().top - list.scrollTop;
    const rows = items.map((item) => {
      const element = elements.current.get(item.id)!;
      const offset = new DOMMatrixReadOnly(getComputedStyle(element).transform).m42;
      const top = element.getBoundingClientRect().top - listTop - offset;
      return { id: item.id, element, top, offset };
    });
    const previous = tops.current;
    tops.current = new Map(rows.map(({ id, top }) => [id, top]));
    // 最初の表示で並んでいる行は、新しく入った行ではない
    if (!previous) return;

    // 下へスクロールしているときは、ブラウザーのスクロールアンカーが見えている行を止めておく
    // 動きを減らす設定のときは、メニューの開閉と同じく動かさず、透明から不透明への切り替えだけにする
    const canMove =
      list.scrollTop <= 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const motion of rowMotions(previous, rows)) {
      const element = elements.current.get(motion.id)!;
      if (motion.kind === "enter") {
        element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: EASING });
        continue;
      }
      moves.current.get(motion.id)?.cancel();
      moves.current.delete(motion.id);
      if (!canMove) continue;
      const move = element.animate(
        [{ transform: `translateY(${motion.from}px)` }, { transform: "none" }],
        { duration: 200, easing: EASING },
      );
      moves.current.set(motion.id, move);
      move.onfinish = () => {
        if (moves.current.get(motion.id) === move) moves.current.delete(motion.id);
      };
    }
  }, [items]);

  return (
    <section
      aria-label="みんなの新着！"
      className="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl border border-base-bg bg-dark-surface p-4"
    >
      <h2 className="font-noto text-xs leading-[1.18] font-bold">みんなの新着！</h2>
      {items.length === 0 && <p className="text-sm text-dark-text/60">「！」はまだありません</p>}
      <ul ref={listRef} className="flex min-h-0 flex-col gap-4 overflow-y-auto">
        {items.map((item) => {
          const kind = EXCLAMATION_KINDS.find((kind) => kind.id === item.kind)!;
          return (
            <li
              key={item.id}
              ref={(element) => {
                elements.current.set(item.id, element!);
                return () => {
                  elements.current.delete(item.id);
                };
              }}
              className="flex items-center gap-3"
            >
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
