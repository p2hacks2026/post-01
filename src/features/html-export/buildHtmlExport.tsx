import type { Exclamation } from "@shared/exclamation";
import {
  EXCLAMATION_KINDS,
  type ExclamationKind,
  type ExclamationKindId,
} from "@shared/exclamation-kinds";
import { type CSSProperties, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HTML_EXPORT_SCRIPT } from "./html-export-script";
import { HTML_EXPORT_STYLE } from "./html-export-style";

// time は「！」の md の「時間の表示」のとおりに作った文字列（例: 00:12、開始前）
export type HtmlExportExclamation = Exclamation & { time: string };

// ファイルの外を読み込まないように、画像はすべて data URL で受け取る
export type HtmlExportSlide = {
  imageDataUrl: string;
  // そのスライドの「！」で、送信時刻の古い順に並ぶ
  exclamations: readonly HtmlExportExclamation[];
};

export type HtmlExportWord = { label: string; fontSize: number; color: string };

export type HtmlExportInput = {
  title: string;
  presentationName: string;
  presenterName: string;
  // 発表の開始と終了の時刻（Unix 時刻のミリ秒）。ファイルを作る端末のタイムゾーンで出す
  startedAt: number;
  endedAt: number;
  slides: readonly HtmlExportSlide[];
  // 件数の多い順に並んだワードクラウドの言葉
  words: readonly HtmlExportWord[];
  kindIconDataUrls: Record<ExclamationKindId, string>;
  // 書体の @font-face と規約のコメント。embedFonts で作る
  fontFaceCss: string;
};

// 「！の個数」は、定義の順ではなく Figma の HTML 出力のフレームの順に並べる。
// Record にしているので、定義に種類を足して並び順に足し忘れると型チェックが失敗する
const COUNT_ORDER: Record<ExclamationKindId, number> = {
  wa: 0,
  atsui: 1,
  omoshiroi: 2,
  naruhodo: 3,
  naichau: 4,
  kininaru: 5,
};

const KINDS_IN_COUNT_ORDER = EXCLAMATION_KINDS.toSorted(
  (a, b) => COUNT_ORDER[a.id] - COUNT_ORDER[b.id],
);

const KINDS_BY_ID = Object.fromEntries(EXCLAMATION_KINDS.map((kind) => [kind.id, kind])) as Record<
  ExclamationKindId,
  ExclamationKind
>;

const ANONYMOUS_NAME = "匿名";

export const WORD_CLOUD_HEADING = "みんなの注目！";

function slideId(index: number) {
  return `slide-${index + 1}`;
}

function formatClock(date: Date) {
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatPresentationTime(startedAt: number, endedAt: number) {
  const start = new Date(startedAt);
  return `${start.getMonth() + 1}月${start.getDate()}日 ${formatClock(start)}~${formatClock(new Date(endedAt))}`;
}

function positionStyle({ position }: Exclamation) {
  return { left: `${position.x * 100}%`, top: `${position.y * 100}%` };
}

// アイコンの data URL は、<main> のカスタムプロパティ（--icon-<種類の ID>）に1回だけ入れて参照する。
// 「！」ごとに <img> へ入れると、同じ data URL が件数の2倍ファイルに入る
function iconVariables(kindIconDataUrls: HtmlExportInput["kindIconDataUrls"]): CSSProperties {
  return Object.fromEntries(
    EXCLAMATION_KINDS.map((kind) => [
      `--icon-${kind.id}`,
      `url(${JSON.stringify(kindIconDataUrls[kind.id])})`,
    ]),
  );
}

function KindIcon({
  kind,
  className,
  decorative = false,
}: {
  kind: ExclamationKind;
  className: string;
  decorative?: boolean;
}) {
  return (
    <span
      className={`icon ${className}`}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": kind.name })}
      style={{ backgroundImage: `var(--icon-${kind.id})` }}
    />
  );
}

function ExclamationCounts({ input }: { input: HtmlExportInput }) {
  const exclamations = input.slides.flatMap((slide) => slide.exclamations);
  return (
    // TODO: フレームではこの箱にワードクラウドと同じ見出しがある。md とフレームが食い違っていて未決なので、見出しは出さない
    <section className="box counts" aria-label="！の個数">
      {KINDS_IN_COUNT_ORDER.map((kind) => (
        <div key={kind.id} className="count">
          <KindIcon kind={kind} className="count-icon" decorative />
          <div className="count-text">
            <span className="count-number">
              {exclamations.filter((exclamation) => exclamation.kind === kind.id).length}
            </span>
            <span className="count-name">{kind.name}</span>
          </div>
        </div>
      ))}
    </section>
  );
}

function WordCloud({ words }: { words: readonly HtmlExportWord[] }) {
  return (
    <section className="box cloud">
      <h2 className="box-heading">{WORD_CLOUD_HEADING}</h2>
      {/* TODO: フレームは言葉を散らして置いている。ファイルの中で位置を決める方法が決まるまで、中央に寄せて折り返す */}
      <div className="cloud-words">
        {words.map((word, index) => (
          // 省略した言葉は同じ文字列になることがあるので、並び順を key にする。
          // renderToStaticMarkup で1回出力するだけで並び替えないので、添字でも困らない
          // oxlint-disable-next-line react/no-array-index-key
          <span key={index} style={{ fontSize: `${word.fontSize}px`, color: word.color }}>
            {word.label}
          </span>
        ))}
      </div>
    </section>
  );
}

// 選んだ「！」は、「○」の代わりに種類のアイコンと文章の吹き出しを出し、一覧の行を目立たせる。
// 切り替えは html-export-script.ts が、同じ data-exclamation-id の要素の aria-pressed で行う
function SlideMarkers({ exclamations }: { exclamations: readonly HtmlExportExclamation[] }) {
  return exclamations.map((exclamation) => {
    const kind = KINDS_BY_ID[exclamation.kind];
    return (
      <Fragment key={exclamation.id}>
        <button
          type="button"
          className="marker"
          data-exclamation-id={exclamation.id}
          aria-pressed={false}
          aria-label={`${kind.name} ${exclamation.username ?? ANONYMOUS_NAME}`}
          style={{ ...positionStyle(exclamation), backgroundColor: kind.color }}
        />
        <button
          type="button"
          className="callout"
          data-exclamation-id={exclamation.id}
          aria-pressed={false}
          style={positionStyle(exclamation)}
        >
          <span className="callout-pin">
            <KindIcon kind={kind} className="callout-icon" />
            <span className="callout-dot" style={{ backgroundColor: kind.color }} />
          </span>
          {exclamation.text !== null && <span className="callout-text">{exclamation.text}</span>}
        </button>
      </Fragment>
    );
  });
}

// 一覧には文章のある「！」だけを出す。文章のない「！」は「○」と個数にだけ出る
function ExclamationRows({ exclamations }: { exclamations: readonly HtmlExportExclamation[] }) {
  const withText = exclamations.filter((exclamation) => exclamation.text !== null);
  return (
    <ol className="rows">
      {withText.map((exclamation) => {
        const kind = KINDS_BY_ID[exclamation.kind];
        return (
          <li key={exclamation.id}>
            <button
              type="button"
              className="row"
              data-exclamation-id={exclamation.id}
              aria-pressed={false}
            >
              <KindIcon kind={kind} className="row-icon" />
              <span className="row-text">
                <span className="row-meta" style={{ color: kind.color }}>
                  <span className="row-name">{exclamation.username ?? ANONYMOUS_NAME}</span>
                  <span className="row-time">{exclamation.time}</span>
                </span>
                <span className="row-body">{exclamation.text}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

// 振り返り画面のスライドの一覧と同じ並び。画像は、ファイルに同じ data URL を2回入れないよう、
// html-export-script.ts が開いたときにスライドのまとまりの画像から写す
function SlideList({ slides }: { slides: readonly HtmlExportSlide[] }) {
  return (
    <ol className="thumbs">
      {slides.map((slide, index) => {
        const count = slide.exclamations.length;
        const kinds = KINDS_IN_COUNT_ORDER.filter((kind) =>
          slide.exclamations.some((exclamation) => exclamation.kind === kind.id),
        );
        return (
          <li key={slideId(index)} className="thumb">
            <span className="thumb-number">{index + 1}</span>
            <a
              className="thumb-link"
              href={`#${slideId(index)}`}
              aria-label={`スライド ${index + 1}、「！」${count} 件`}
            >
              <img className="thumb-image" alt="" data-thumbnail-of={slideId(index)} />
              {count > 0 && (
                <span className="thumb-count" aria-hidden>
                  {count}
                </span>
              )}
            </a>
            <span className="thumb-kinds" aria-hidden>
              {kinds.map((kind) => (
                <span key={kind.id} style={{ backgroundColor: kind.color }} />
              ))}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function HtmlExportDocument({ input }: { input: HtmlExportInput }) {
  return (
    <html lang="ja">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{input.title}</title>
        {/* React は <style> の子の文字列にある </style を書き換えるので、要素の外には出ない */}
        <style>{input.fontFaceCss}</style>
        <style dangerouslySetInnerHTML={{ __html: HTML_EXPORT_STYLE }} />
      </head>
      <body>
        <div className="layout">
          <aside className="band" aria-label="スライドの一覧">
            <div className="band-header">
              <h1 className="band-name">{input.presentationName}</h1>
              <p className="band-presenter">{input.presenterName}</p>
            </div>
            <SlideList slides={input.slides} />
          </aside>
          <main className="page" style={iconVariables(input.kindIconDataUrls)}>
            <header className="header">
              {/* 帯は印刷しないので、印刷したときだけ発表名と発表者名をここに出す */}
              <div className="print-title" aria-hidden>
                <p className="presentation-name">{input.presentationName}</p>
                <p className="presenter-name">{input.presenterName}</p>
              </div>
              <p className="presentation-time">
                {formatPresentationTime(input.startedAt, input.endedAt)}
              </p>
            </header>
            <div className="summary">
              <ExclamationCounts input={input} />
              <WordCloud words={input.words} />
            </div>
            {input.slides.map((slide, index) => (
              <section
                key={slideId(index)}
                id={slideId(index)}
                className="slide"
                aria-label={`スライド ${index + 1}`}
              >
                <div className="slide-frame">
                  <div className="slide-canvas">
                    <img
                      src={slide.imageDataUrl}
                      alt={`スライド ${index + 1}`}
                      className="slide-image"
                    />
                    <SlideMarkers exclamations={slide.exclamations} />
                  </div>
                </div>
                <ExclamationRows exclamations={slide.exclamations} />
              </section>
            ))}
          </main>
        </div>
        <script dangerouslySetInnerHTML={{ __html: HTML_EXPORT_SCRIPT }} />
      </body>
    </html>
  );
}

// 返す文字列は、そのまま .html ファイルの中身にできる
export function buildHtmlExport(input: HtmlExportInput): string {
  return `<!DOCTYPE html>${renderToStaticMarkup(<HtmlExportDocument input={input} />)}`;
}
