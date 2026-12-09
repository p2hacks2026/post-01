import type { Exclamation } from "@shared/exclamation";
import { formatExclamationTime } from "../../features/exclamation/exclamation-time";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import type { ReviewSlide } from "./ReviewScreen";
import { kindOf } from "./kinds";

const SHADOW = "drop-shadow-[0_4px_2px_rgb(0_0_0/0.25)]";

function positionStyle({ position }: Exclamation) {
  return { left: `${position.x * 100}%`, top: `${position.y * 100}%` };
}

function Marker({ exclamation }: { exclamation: Exclamation }) {
  return (
    <span
      className={`absolute size-4 -translate-1/2 rounded-full ${SHADOW}`}
      style={{ ...positionStyle(exclamation), backgroundColor: kindOf(exclamation.kind).color }}
    />
  );
}

// 「○」の上に種類のアイコンを、右に文章を出す。「○」の中心が「！」の位置に来るようにずらす
function Callout({ exclamation }: { exclamation: Exclamation }) {
  const kind = kindOf(exclamation.kind);
  return (
    <div
      // w-max がないと、スライドの右端に近い「！」ほど残りの幅に縮んで文章が折り返す
      className={`absolute flex w-max -translate-x-7.5 -translate-y-19.5 items-start gap-5 ${SHADOW}`}
      style={positionStyle(exclamation)}
    >
      <div className="flex shrink-0 flex-col items-center gap-2.5">
        <img src={EXCLAMATION_KIND_ICONS[kind.id]} alt={kind.name} className="size-15" />
        <span className="size-4 rounded-full" style={{ backgroundColor: kind.color }} />
      </div>
      {/* TODO: 文章のない「！」を押したときの見た目は md にない。決まるまではアイコンだけを出す */}
      {exclamation.text !== null && (
        <p className="flex min-h-15 w-max max-w-80 items-center rounded-[5px] bg-dark-surface py-3 pr-4 pl-6 text-base wrap-anywhere">
          {exclamation.text}
        </p>
      )}
    </div>
  );
}

export function SlideSection({
  id,
  slideNumber,
  slide,
  timeOrigin,
  selectedId,
  onSelectExclamation,
}: {
  id: string;
  slideNumber: number;
  slide: ReviewSlide;
  timeOrigin: number;
  selectedId: string | null;
  onSelectExclamation: (id: string) => void;
}) {
  return (
    <section
      id={id}
      aria-label={`スライド ${slideNumber}`}
      className="flex scroll-mt-10 items-start gap-5"
    >
      {/* sticky の止まる範囲は親の section の中なので、「！」の一覧が終わると次のまとまりと入れ替わる。
          top はスクロールする場所の上の余白から数えるので、0 で余白のすぐ下に止まる */}
      <div className="sticky top-0 min-w-0 flex-1 border border-dark-slide-border">
        <img
          src={slide.imageUrl}
          alt={`スライド ${slideNumber}`}
          loading="lazy"
          className="block aspect-video w-full object-contain"
        />
        {slide.exclamations.map((exclamation) =>
          exclamation.id === selectedId ? (
            <Callout key={exclamation.id} exclamation={exclamation} />
          ) : (
            <Marker key={exclamation.id} exclamation={exclamation} />
          ),
        )}
      </div>
      {/* TODO: 「！」が1件もないスライドの一覧の場所に出すものは md にない。決まるまでは空の枠を出す */}
      <ol className="flex min-h-15 w-89 shrink-0 flex-col gap-4 rounded-xl border border-base-bg bg-dark-surface px-6 py-4">
        {slide.exclamations.map((exclamation) => {
          const kind = kindOf(exclamation.kind);
          return (
            <li key={exclamation.id}>
              {/* TODO: 出した文章を消す操作は md にない。決まるまでは、同じ行をもう一度押すと消す */}
              <button
                type="button"
                aria-pressed={exclamation.id === selectedId}
                className="flex w-full items-center gap-3 text-left"
                onClick={() => onSelectExclamation(exclamation.id)}
              >
                <img
                  src={EXCLAMATION_KIND_ICONS[kind.id]}
                  alt={kind.name}
                  className="size-9 shrink-0"
                />
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="flex items-baseline gap-1.5" style={{ color: kind.color }}>
                    <span className="text-[11px] tracking-[0.05em]">
                      {exclamation.username ?? "匿名"}
                    </span>
                    <span className="text-[8px] tracking-[0.05em]">
                      {formatExclamationTime(exclamation.sentAt, timeOrigin)}
                    </span>
                  </p>
                  {/* TODO: 文章のない「！」の行の見た目は md にない。決まるまでは名前と時間だけを出す */}
                  {exclamation.text !== null && (
                    <p className="text-lg leading-none font-bold tracking-[0.1em] wrap-anywhere">
                      {exclamation.text}
                    </p>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
