import {
  hasPosition,
  usernameOrGuest,
  type Exclamation,
  type ExclamationPosition,
} from "@shared/exclamation";
import {
  EXCLAMATION_KINDS,
  type ExclamationKind,
  type ExclamationKindId,
} from "@shared/exclamation-kinds";
import { type CSSProperties, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CLOUD_AREA } from "./cloud-area";
import { HTML_EXPORT_SCRIPT } from "./html-export-script";
import { HTML_EXPORT_STYLE } from "./html-export-style";

// time は「！」の md の「時間の表示」のとおりに作った文字列（例: 00:12、開始前）
// reactionCounts はコメントに付いたリアクションの種類ごとの件数。0件の種類は入れず、並びは振り返り画面と同じものを受け取る
export type HtmlExportExclamation = Exclamation & {
  time: string;
  reactionCounts: readonly { kindId: ExclamationKindId; count: number }[];
};

// ファイルの外を読み込まないように、画像はすべて data URL で受け取る
export type HtmlExportSlide = {
  imageDataUrl: string;
  // そのスライドの「！」で、送信時刻の古い順に並ぶ
  exclamations: readonly HtmlExportExclamation[];
  // 見出しの行に出す、一覧から外した文章のない「！」の種類ごとの数。数え方と並びは振り返り画面と同じものを受け取る
  textlessCounts: readonly { kindId: ExclamationKindId; count: number }[];
};

// x と y は CLOUD_AREA の中心を原点にした、文字の横の中心とベースラインの位置
export type HtmlExportWord = {
  label: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
};

export type HtmlExportInput = {
  title: string;
  presentationName: string;
  presenterName: string;
  // 振り返り画面の md の「日付・発表した長さ」のとおりに作った文字列（例: 「12月13日」と「発表時間：6分30秒」を全角スペースでつなぐ）
  presentationTime: string;
  slides: readonly HtmlExportSlide[];
  // 位置を決めたワードクラウドの言葉
  words: readonly HtmlExportWord[];
  kindIconDataUrls: Record<ExclamationKindId, string>;
  // 書体の @font-face と規約のコメント。embedFonts で作る
  fontFaceCss: string;
};

const KINDS_BY_ID = Object.fromEntries(EXCLAMATION_KINDS.map((kind) => [kind.id, kind])) as Record<
  ExclamationKindId,
  ExclamationKind
>;

export const WORD_CLOUD_HEADING = "みんなの注目！";

function slideId(index: number) {
  return `slide-${index + 1}`;
}

function positionStyle({ position }: { position: ExclamationPosition }) {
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
    <section className="box counts" aria-label="！の個数">
      <ul className="count-list">
        {EXCLAMATION_KINDS.map((kind) => (
          <li key={kind.id} className="count">
            <KindIcon kind={kind} className="count-icon" decorative />
            <div className="count-text">
              <span className="count-number">
                {exclamations.filter((exclamation) => exclamation.kind === kind.id).length}
              </span>
              <span className="count-name">{kind.name}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WordCloud({ words }: { words: readonly HtmlExportWord[] }) {
  return (
    <section className="box cloud">
      <h2 className="box-heading">{WORD_CLOUD_HEADING}</h2>
      {/* 箱が狭いときは、言葉の位置を保ったまま全体を縮める */}
      <svg
        className="cloud-words"
        viewBox={`${-CLOUD_AREA[0] / 2} ${-CLOUD_AREA[1] / 2} ${CLOUD_AREA[0]} ${CLOUD_AREA[1]}`}
      >
        {words.map((word) => (
          // 省略した言葉は同じ文字列になることがあるが、置いた言葉は重ならないので位置は重ならない
          <text
            key={`${word.x},${word.y}`}
            x={word.x}
            y={word.y}
            textAnchor="middle"
            fontSize={word.fontSize}
            fill={word.color}
          >
            {word.label}
          </text>
        ))}
      </svg>
    </section>
  );
}

// 選んだ「！」は、「○」の代わりに種類のアイコンと文章の吹き出しを出し、一覧の行を目立たせる。
// 切り替えは html-export-script.ts が、同じ data-exclamation-id の要素の aria-pressed で行う
// 位置のない「！」は、一覧にだけ出る
function SlideMarkers({ exclamations }: { exclamations: readonly HtmlExportExclamation[] }) {
  return exclamations.filter(hasPosition).map((exclamation) => {
    const kind = KINDS_BY_ID[exclamation.kind];
    return (
      <Fragment key={exclamation.id}>
        <button
          type="button"
          className="marker"
          data-exclamation-id={exclamation.id}
          aria-pressed={false}
          aria-label={`${kind.name} ${usernameOrGuest(exclamation.username)}`}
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

// 振り返り画面の見出しの行と同じく、何枚目かと全体の枚数、一覧に出さなかった文章のない「！」の数を出す
function SlideHeading({
  slideNumber,
  slideCount,
  textlessCounts,
}: {
  slideNumber: number;
  slideCount: number;
  textlessCounts: HtmlExportSlide["textlessCounts"];
}) {
  return (
    <div className="slide-heading">
      <p className="slide-number">
        <span className="slide-number-current">{slideNumber}</span>
        <span className="slide-number-total"> / {slideCount}</span>
      </p>
      {textlessCounts.length > 0 && (
        <ul className="textless-counts" aria-label="文章のない「！」の数">
          {textlessCounts.map(({ kindId, count }) => (
            <li key={kindId} className="textless-count">
              <KindIcon kind={KINDS_BY_ID[kindId]} className="textless-icon" />
              {count}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RowContent({ exclamation }: { exclamation: HtmlExportExclamation }) {
  const kind = KINDS_BY_ID[exclamation.kind];
  return (
    <>
      <KindIcon kind={kind} className="row-icon" />
      <span className="row-text">
        <span className="row-meta" style={{ color: kind.commentTextColor }}>
          <span className="row-name">{usernameOrGuest(exclamation.username)}</span>
          <span className="row-time">{exclamation.time}</span>
        </span>
        <span className="row-body">{exclamation.text}</span>
        {exclamation.reactionCounts.length > 0 && (
          <ul className="reactions" aria-label="リアクションの件数">
            {exclamation.reactionCounts.map(({ kindId, count }) => (
              <li key={kindId} className="reaction">
                <KindIcon kind={KINDS_BY_ID[kindId]} className="reaction-icon" />
                {count}
              </li>
            ))}
          </ul>
        )}
      </span>
    </>
  );
}

// 一覧には文章のある「！」だけを出す。文章のない「！」は、「○」、見出しの行の数、「！の個数」にだけ出る。
// 位置のない「！」の行は、押しても何も起きないようにボタンにせず、html-export-script.ts が拾う data-exclamation-id も付けない
function ExclamationRows({ exclamations }: { exclamations: readonly HtmlExportExclamation[] }) {
  const withText = exclamations.filter((exclamation) => exclamation.text !== null);
  if (withText.length === 0) {
    return <div className="rows-space" />;
  }
  return (
    <ol className="rows">
      {withText.map((exclamation) => (
        <li key={exclamation.id}>
          {hasPosition(exclamation) ? (
            <button
              type="button"
              className="row"
              data-exclamation-id={exclamation.id}
              aria-pressed={false}
            >
              <RowContent exclamation={exclamation} />
            </button>
          ) : (
            <div className="row">
              <RowContent exclamation={exclamation} />
            </div>
          )}
        </li>
      ))}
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
        const kinds = EXCLAMATION_KINDS.filter((kind) =>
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
              <p className="presentation-time">{input.presentationTime}</p>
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
                <div className="slide-side">
                  <SlideHeading
                    slideNumber={index + 1}
                    slideCount={input.slides.length}
                    textlessCounts={slide.textlessCounts}
                  />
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
