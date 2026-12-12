import {
  hasPosition,
  usernameOrGuest,
  type Exclamation,
  type ExclamationPosition,
} from "@shared/exclamation";
import { formatExclamationTime } from "../../features/exclamation/exclamation-time";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { ReactionCounts } from "../../features/exclamation/ReactionCounts";
import type { ReviewExclamation, ReviewSlide } from "./ReviewScreen";
import { kindOf } from "./kinds";
import { exclamationsWithText, textlessCountsByKind } from "./review-exclamations";

const SHADOW = "drop-shadow-[0_4px_2px_rgb(0_0_0/0.25)]";

// 吹き出しを出している間は、ほかの「○」を薄くして吹き出しを目立たせる
type PlacedExclamation = Exclamation & { position: ExclamationPosition };

function Marker({ exclamation, dimmed }: { exclamation: PlacedExclamation; dimmed: boolean }) {
  return (
    <span
      className={`absolute size-4 -translate-1/2 rounded-full ${SHADOW} ${dimmed ? "opacity-30" : ""}`}
      style={{
        left: `${exclamation.position.x * 100}%`,
        top: `${exclamation.position.y * 100}%`,
        backgroundColor: kindOf(exclamation.kind).color,
      }}
    />
  );
}

// 「○」の上に種類のアイコンを、右に文章を出す。「○」の中心が「！」の位置に来るようにずらす。
// スライドの右半分の「！」は文章を左に出し、幅をスライドの端までに抑える。右の「！」の一覧に被らないようにするため。
// スライドの上のほうの「！」はアイコンを「○」の下に出す。スライドが画面の上に止まっているとき、
// 「○」の 78px 上から始まるアイコンが画面の外に切れるため
function Callout({ exclamation }: { exclamation: PlacedExclamation }) {
  const kind = kindOf(exclamation.kind);
  const { x, y } = exclamation.position;
  const textOnLeft = x > 0.5;
  const iconBelow = y < 0.25;
  return (
    <div
      // w-max がないと、スライドの端に近い「！」ほど残りの幅に縮んで文章が折り返す
      className={`absolute z-10 flex w-max items-start gap-5 ${SHADOW} ${
        textOnLeft ? "translate-x-7.5 flex-row-reverse" : "-translate-x-7.5"
      } ${iconBelow ? "-translate-y-2" : "-translate-y-19.5"}`}
      style={{
        top: `${y * 100}%`,
        ...(textOnLeft
          ? { right: `${(1 - x) * 100}%`, maxWidth: `calc(${x * 100}% + 30px)` }
          : { left: `${x * 100}%`, maxWidth: `calc(${(1 - x) * 100}% + 30px)` }),
      }}
    >
      <div
        className={`flex shrink-0 items-center gap-2.5 ${iconBelow ? "flex-col-reverse" : "flex-col"}`}
      >
        <img src={EXCLAMATION_KIND_ICONS[kind.id]} alt={kind.name} className="size-15" />
        <span className="size-4 rounded-full" style={{ backgroundColor: kind.color }} />
      </div>
      {exclamation.text !== null && (
        <p
          className={`flex min-h-15 w-max max-w-80 items-center rounded-[5px] bg-dark-surface py-3 pr-4 pl-6 text-base wrap-anywhere ${
            iconBelow ? "mt-6.5" : ""
          }`}
        >
          {exclamation.text}
        </p>
      )}
    </div>
  );
}

// 左に何枚目かと全体の枚数を、右に一覧に出さなかった文章のない「！」の数を種類ごとに出す。
// 文章のない「！」がないスライドでも行の高さを保ち、まとまりごとに画像の上端の位置をそろえる。
// 数の組が1行に入らない幅では、組を縮めずに折り返す
function SlideHeading({
  slideNumber,
  slideCount,
  exclamations,
}: {
  slideNumber: number;
  slideCount: number;
  exclamations: readonly Exclamation[];
}) {
  const counts = textlessCountsByKind(exclamations);
  return (
    <div className="flex min-h-8 items-center justify-between gap-x-4 font-bold">
      {/* 「/ 12」の前の間は字の空白で取り、文字として読んだときも「3 / 12」になるようにする */}
      <p className="whitespace-nowrap">
        <span className="text-xl">{slideNumber}</span>
        <span className="text-sm text-dark-text-muted"> / {slideCount}</span>
      </p>
      {counts.length > 0 && (
        <ul
          aria-label="文章のない「！」の数"
          className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1"
        >
          {counts.map(({ kind, count }) => (
            <li key={kind.id} className="flex items-center gap-1">
              <img
                src={EXCLAMATION_KIND_ICONS[kind.id]}
                alt={kind.name}
                className="size-6 shrink-0"
              />
              {count}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SlideSection({
  id,
  slideNumber,
  slideCount,
  slide,
  timeOrigin,
  selectedId,
  onSelectExclamation,
}: {
  id: string;
  slideNumber: number;
  slideCount: number;
  slide: ReviewSlide;
  timeOrigin: number;
  selectedId: string | null;
  onSelectExclamation: (id: string) => void;
}) {
  return (
    <section
      id={id}
      aria-label={`スライド ${slideNumber}`}
      className="flex scroll-mt-3 items-start gap-5"
    >
      {/* 見出しの行と画像を一緒に止める。sticky の止まる範囲は親の section の中なので、「！」の一覧が終わると次のまとまりと入れ替わる。
          top はスクロールする場所の上の余白から数えるので、0 で余白のすぐ下に止まる。
          吹き出しを出しているまとまりは手前に出す。下にはみ出た吹き出しが、次のまとまりの画像に隠れるため */}
      <div
        className={`sticky top-0 flex min-w-0 flex-1 flex-col gap-3 ${
          slide.exclamations.some((exclamation) => exclamation.id === selectedId) ? "z-10" : ""
        }`}
      >
        <SlideHeading
          slideNumber={slideNumber}
          slideCount={slideCount}
          exclamations={slide.exclamations}
        />
        <div className="relative border border-dark-slide-border">
          <img
            src={slide.imageUrl}
            alt={`スライド ${slideNumber}`}
            loading="lazy"
            className="block aspect-video w-full object-contain"
          />
          {/* 位置のない「！」は、右の一覧にだけ出る */}
          {slide.exclamations
            .filter(hasPosition)
            .map((exclamation) =>
              exclamation.id === selectedId ? (
                <Callout key={exclamation.id} exclamation={exclamation} />
              ) : (
                <Marker
                  key={exclamation.id}
                  exclamation={exclamation}
                  dimmed={selectedId !== null}
                />
              ),
            )}
        </div>
      </div>
      <ExclamationList
        exclamations={exclamationsWithText(slide.exclamations)}
        timeOrigin={timeOrigin}
        selectedId={selectedId}
        onSelectExclamation={onSelectExclamation}
      />
    </section>
  );
}

// 余白は負のマージンで打ち消して、押した行の背景を付けても行の位置を変えない
const ROW_CLASS = "-m-1 flex w-[calc(100%+8px)] items-start gap-3 rounded-lg p-1 text-left";

function RowContent({
  exclamation,
  timeOrigin,
}: {
  exclamation: ReviewExclamation & { text: string };
  timeOrigin: number;
}) {
  const kind = kindOf(exclamation.kind);
  return (
    <>
      <img src={EXCLAMATION_KIND_ICONS[kind.id]} alt={kind.name} className="size-9 shrink-0" />
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className="flex flex-col gap-1">
          <p className="flex items-baseline gap-1.5" style={{ color: kind.commentTextColor }}>
            <span className="text-[11px] tracking-[0.05em]">
              {usernameOrGuest(exclamation.username)}
            </span>
            <span className="text-[8px] tracking-[0.05em]">
              {formatExclamationTime(exclamation.sentAt, timeOrigin)}
            </span>
          </p>
          <p className="text-lg leading-normal font-bold tracking-[0.1em] wrap-anywhere">
            {exclamation.text}
          </p>
        </div>
        <ReactionCounts counts={exclamation.reactionCounts} />
      </div>
    </>
  );
}

// 出す「！」がないときは枠を出さず、幅だけ空けてスライドの画像の大きさをほかのまとまりとそろえる。
// 位置のない「！」の行は、押しても何も起きないようにボタンにしない
function ExclamationList({
  exclamations,
  timeOrigin,
  selectedId,
  onSelectExclamation,
}: {
  exclamations: readonly (ReviewExclamation & { text: string })[];
  timeOrigin: number;
  selectedId: string | null;
  onSelectExclamation: (id: string) => void;
}) {
  if (exclamations.length === 0) {
    return <div className="w-89 shrink-0" />;
  }
  return (
    // 上の余白は見出しの行（min-h-8）と画像との間（gap-3）の分で、一覧の上端を画像の上端にそろえる
    <ol className="mt-11 flex w-89 shrink-0 flex-col gap-3 rounded-xl border border-base-bg bg-dark-surface p-4">
      {exclamations.map((exclamation) => (
        <li key={exclamation.id}>
          {hasPosition(exclamation) ? (
            <button
              type="button"
              aria-pressed={exclamation.id === selectedId}
              // 押した行の背景は HTML 出力の行と同じにする
              className={`${ROW_CLASS} aria-pressed:bg-dark-border`}
              onClick={() => onSelectExclamation(exclamation.id)}
            >
              <RowContent exclamation={exclamation} timeOrigin={timeOrigin} />
            </button>
          ) : (
            <div className={ROW_CLASS}>
              <RowContent exclamation={exclamation} timeOrigin={timeOrigin} />
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
