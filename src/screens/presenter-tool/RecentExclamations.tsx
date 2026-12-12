import {
  usernameOrGuest,
  type Exclamation,
  type ReactionCounts as Counts,
} from "@shared/exclamation";
import { getExclamationKind } from "@shared/exclamation-kinds";
import { useEffect, useLayoutEffect, useRef } from "react";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { ReactionCounts } from "../../features/exclamation/ReactionCounts";
import type { TextlessExclamationGroup } from "./recent-exclamations";
import { rowMotions } from "./row-motions";
import { type TextlessChipPrevious, textlessLaneMotions } from "./textless-lane-motions";

// presentationTime は、起点から送信時刻までの「分:秒」か「開始前」
export type RecentExclamation = Pick<Exclamation, "id" | "slideNumber" | "kind" | "username"> & {
  text: string;
  presentationTime: string;
  reactionCounts: Counts;
};

const EASING = "cubic-bezier(.05, .7, .1, 1)";
const POP_EASING = "cubic-bezier(.22, 1, .36, 1)";
const LANE_MASK = "linear-gradient(to right, #000 0%, #000 82%, transparent 100%)";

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

function TextlessExclamationLane({
  items,
  loading,
}: {
  items: readonly TextlessExclamationGroup[];
  loading: boolean;
}) {
  const laneRef = useRef<HTMLDivElement>(null);
  const previousRef = useRef<Map<string, TextlessChipPrevious> | null>(null);
  const chipElements = useRef(new Map<string, HTMLDivElement>());
  const bloomElements = useRef(new Map<string, HTMLSpanElement>());
  const runningAnimations = useRef(new Map<string, Animation>());

  useEffect(() => {
    const animations = runningAnimations.current;
    return () => {
      for (const animation of animations.values()) animation.cancel();
      animations.clear();
    };
  }, []);

  useLayoutEffect(() => {
    if (loading) return;

    const laneLeft = laneRef.current?.getBoundingClientRect().left ?? 0;
    const chips = items.flatMap((item) => {
      const element = chipElements.current.get(item.id);
      if (!element) return [];
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
      const scaleShift = (element.offsetWidth * (1 - matrix.a)) / 2;
      const left = element.getBoundingClientRect().left - laneLeft - matrix.m41 - scaleShift;
      return [{ id: item.id, left, offset: matrix.m41, count: item.count }];
    });

    const previous = previousRef.current;
    previousRef.current = new Map(chips.map(({ id, left, count }) => [id, { left, count }]));
    // 描き始めたときに並んでいるグループには動きを付けない。そのあと空から入った最初の1件は新着として出す
    if (!previous) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const motion of textlessLaneMotions(previous, chips)) {
      const element = chipElements.current.get(motion.id);
      if (!element || typeof element.animate !== "function") continue;

      runningAnimations.current.get(motion.id)?.cancel();
      runningAnimations.current.delete(motion.id);

      const bloom = bloomElements.current.get(motion.id);

      if (motion.kind === "enter") {
        const animation = reducedMotion
          ? element.animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 150,
              easing: EASING,
            })
          : element.animate(
              [
                { opacity: 0, transform: "scale(0.28)", offset: 0 },
                { opacity: 1, transform: "scale(1.06)", offset: 0.62 },
                { opacity: 1, transform: "scale(1)", offset: 1 },
              ],
              { duration: 400, easing: POP_EASING },
            );
        runningAnimations.current.set(motion.id, animation);
        if (!reducedMotion && bloom && typeof bloom.animate === "function") {
          bloom.animate(
            [
              { opacity: 0.6, transform: "scale(0.45)" },
              { opacity: 0, transform: "scale(1.55)" },
            ],
            { duration: 460, easing: "ease-out" },
          );
        }
        continue;
      }

      if (motion.kind === "bump") {
        if (reducedMotion) continue;
        const animation = element.animate(
          [
            { transform: "scale(1)", offset: 0 },
            { transform: "scale(1.1)", offset: 0.45 },
            { transform: "scale(1)", offset: 1 },
          ],
          { duration: 280, easing: POP_EASING },
        );
        runningAnimations.current.set(motion.id, animation);
        if (bloom && typeof bloom.animate === "function") {
          bloom.animate(
            [
              { opacity: 0.6, transform: "scale(0.45)" },
              { opacity: 0, transform: "scale(1.55)" },
            ],
            { duration: 380, easing: "ease-out" },
          );
        }
        continue;
      }

      if (reducedMotion) continue;
      const animation = element.animate(
        [{ transform: `translateX(${motion.from}px)` }, { transform: "none" }],
        { duration: 260, easing: EASING },
      );
      runningAnimations.current.set(motion.id, animation);
    }

    for (const [id, animation] of runningAnimations.current) {
      if (!chipElements.current.has(id)) {
        animation.cancel();
        runningAnimations.current.delete(id);
      }
    }
  }, [items, loading]);

  if (loading || items.length === 0) return null;

  return (
    <div
      aria-label="文章のない「！」の新着"
      className="flex shrink-0 items-center overflow-hidden border-b border-white/10 px-0.5 pt-0.5 pb-2"
      style={{ maskImage: LANE_MASK, WebkitMaskImage: LANE_MASK }}
    >
      <div ref={laneRef} className="relative flex items-center gap-2">
        {items.map((item, index) => {
          const kind = getExclamationKind(item.kind);
          const isHead = index === 0;
          const label = item.count > 1 ? `${kind.name} ×${item.count}` : kind.name;
          return (
            <div
              key={item.id}
              ref={(element) => {
                if (element) chipElements.current.set(item.id, element);
                return () => {
                  chipElements.current.delete(item.id);
                };
              }}
              title={label}
              aria-label={label}
              className={
                isHead
                  ? "relative inline-flex min-w-[112px] shrink-0 origin-center items-center gap-[5px] rounded-md bg-white/[0.07] py-[3px] pr-[9px] pl-[3px] will-change-[transform,opacity]"
                  : "relative inline-flex shrink-0 origin-center items-center gap-[3px] will-change-[transform,opacity]"
              }
            >
              <img
                src={EXCLAMATION_KIND_ICONS[kind.id]}
                alt={label}
                className="size-[22px] shrink-0"
              />
              {isHead && (
                <span
                  className="text-[11px] leading-none font-bold whitespace-nowrap"
                  style={{ color: kind.commentTextColor }}
                >
                  {kind.name}
                </span>
              )}
              {item.count > 1 && (
                <span
                  className={
                    isHead
                      ? "text-[11px] leading-none font-bold whitespace-nowrap text-dark-text/88 tabular-nums"
                      : "text-[10px] leading-none font-bold whitespace-nowrap text-dark-text/72 tabular-nums"
                  }
                >
                  {`×${item.count}`}
                </span>
              )}
              <span
                ref={(element) => {
                  if (element) bloomElements.current.set(item.id, element);
                  return () => {
                    bloomElements.current.delete(item.id);
                  };
                }}
                aria-hidden="true"
                className={
                  isHead
                    ? "pointer-events-none absolute -inset-1 rounded-[10px] opacity-0"
                    : "pointer-events-none absolute -inset-1 rounded-full opacity-0"
                }
                style={{
                  background: `radial-gradient(circle, ${kind.color} 0%, transparent 70%)`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RecentExclamations({
  items,
  textlessItems,
  loading,
}: {
  items: readonly RecentExclamation[];
  textlessItems: readonly TextlessExclamationGroup[];
  loading: boolean;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const tops = useRef<Map<string, number>>(null);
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
    // 描き始めたときに並んでいる行には動きを付けない。そのあと空の一覧に入った行は、新しい行として出す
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
      // 動いている途中の行は、あとから重ねた動きが前の動きに勝つので、前の動きは止めない
      if (!canMove) continue;
      element.animate([{ transform: `translateY(${motion.from}px)` }, { transform: "none" }], {
        duration: 200,
        easing: EASING,
      });
    }
  }, [items]);

  return (
    <section
      aria-label="みんなの新着！"
      aria-busy={loading || undefined}
      className="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl border border-base-bg bg-dark-surface p-4"
    >
      <h2 className="font-noto text-xs leading-[1.18] font-bold">みんなの新着！</h2>
      <TextlessExclamationLane items={textlessItems} loading={loading} />
      {loading && items.length === 0 ? (
        <RecentExclamationsSkeleton />
      ) : (
        items.length === 0 && <p className="text-sm text-dark-text/60">「！」はまだありません</p>
      )}
      <ul ref={listRef} className="flex min-h-0 flex-col gap-4 overflow-y-auto pb-0.5">
        {items.map((item) => {
          const kind = getExclamationKind(item.kind);
          return (
            <li
              key={item.id}
              ref={(element) => {
                elements.current.set(item.id, element!);
                return () => {
                  elements.current.delete(item.id);
                };
              }}
              className="flex items-start gap-3"
            >
              <img
                src={EXCLAMATION_KIND_ICONS[kind.id]}
                alt={kind.name}
                title={kind.name}
                className="size-9 shrink-0"
              />
              <div className="flex min-w-0 flex-col gap-2.5">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1 leading-4">
                    <span
                      className="text-[11px] tracking-[0.05em] wrap-anywhere"
                      style={{ color: kind.color }}
                    >
                      {usernameOrGuest(item.username)}
                    </span>
                    <span
                      className="text-[8px] leading-none tracking-[0.05em] whitespace-nowrap tabular-nums"
                      style={{ color: kind.color }}
                    >
                      {item.presentationTime}
                    </span>
                    <span className="inline-flex shrink-0 items-center rounded-full border border-dark-border bg-dark-bg px-1.5 py-0.5 text-[10px] leading-none tracking-[0.04em] whitespace-nowrap text-dark-text/75 tabular-nums">
                      {`${item.slideNumber}枚目`}
                    </span>
                  </div>
                  <p className="text-lg leading-5 font-bold tracking-widest wrap-anywhere">
                    {item.text}
                  </p>
                </div>
                <ReactionCounts counts={item.reactionCounts} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
