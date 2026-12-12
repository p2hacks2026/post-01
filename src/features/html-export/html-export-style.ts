import { CLOUD_AREA } from "./cloud-area";

// 寸法と色は Figma の HTML 出力のフレーム（node 624:9797）にしたがう。左の帯は振り返り画面のスライドの一覧と同じ値にする。
// ファイルは単独で開くので、アプリの Tailwind のテーマは使えず、値をここに直接書く
export const HTML_EXPORT_STYLE = `
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0;
  background: #1e1e1e;
  color: #eeeeee;
  /* 書体は buildHtmlExport が入れる @font-face で読む */
  font-family: "LINE Seed JP", system-ui, sans-serif;
}
/* 一覧から移ったまとまりの上端を、いま見ているスライドを決める線（.page の上の余白）にそろえる */
html { scroll-padding-top: 12px; }
@media (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
}
h1, h2, p, ol, ul { margin: 0; padding: 0; }
ol, ul { list-style: none; }
button { margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: inherit; cursor: pointer; }
img { display: block; }
.icon { display: block; flex-shrink: 0; background: center / contain no-repeat; }

/* 帯だけを画面に止め、本文は文書全体でスクロールする。内側でスクロールさせると印刷で1ページ分しか出ない */
.layout { display: grid; grid-template-columns: 288px minmax(0, 1fr); }
.band { position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; border-right: 2px solid #ff2d42; }
.band-header { display: flex; flex-direction: column; justify-content: center; gap: 4px; height: 64px; flex-shrink: 0; padding: 0 24px; border-bottom: 2px solid #ff2d42; font-weight: 700; }
.band-name, .band-presenter { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.band-name { font-size: 20px; line-height: 1.4; }
.band-presenter { font-size: 16px; line-height: 1.5; color: #7f7f7f; }
.thumbs { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 16px; padding: 28px 24px 28px 16px; color-scheme: dark; }
.thumb { display: flex; align-items: flex-start; gap: 8px; }
.thumb-number { width: 24px; flex-shrink: 0; text-align: right; font-size: 12px; line-height: 16px; font-weight: 700; color: #7f7f7f; }
.thumb-link { position: relative; display: block; flex: 1; min-width: 0; }
.thumb-image { width: 100%; aspect-ratio: 16 / 9; object-fit: contain; border-radius: 5px; background: #e5e5e5; }
/* いま見ているスライドは、画像の寸法を変えずに内側へ枠を重ね、番号を明るくする */
.thumb-link[aria-current="true"]::after { content: ""; position: absolute; inset: 0; border: 2px solid #ff2d42; border-radius: 5px; pointer-events: none; }
.thumb:has(.thumb-link[aria-current="true"]) .thumb-number { color: #eeeeee; }
.thumb-count { z-index: 1; position: absolute; top: -8px; right: -4px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: #ff2d42; box-shadow: 0 0 0 2px #1e1e1e; color: #ffffff; font-size: 12px; line-height: 20px; font-weight: 700; text-align: center; }
/* 高さを 0 にして行の高さをサムネイルだけで決め、6色そろった行だけ伸びるのを防ぐ */
.thumb-kinds { display: grid; grid-auto-flow: column; grid-template-rows: repeat(6, 12px); gap: 4px; width: 12px; height: 0; flex-shrink: 0; }
.thumb-kinds > span { width: 12px; height: 12px; border-radius: 3px; }

.page { padding: 12px 32px 96px; display: flex; flex-direction: column; gap: 32px; }

.header { display: flex; flex-direction: column; font-weight: 700; overflow-wrap: anywhere; }
.print-title { display: none; }
.presentation-name { font-size: 32px; }
.presenter-name { font-size: 24px; color: #b6b6b6; }
/* 振り返り画面の上の行と同じく、高さ 40px の行の縦の中央に置く */
.presentation-time { font-size: 20px; line-height: 40px; letter-spacing: 0.04em; }

/* 「！の個数」とワードクラウドは、振り返り画面と同じく縦に積む */
.summary { display: flex; flex-direction: column; gap: 32px; }
.box { border: 1px solid #404040; border-radius: 12px; background: #2c2c2c; }

.counts { container-type: inline-size; display: flex; align-items: center; justify-content: center; min-height: 160px; padding: 16px; }
/* 振り返り画面と同じく、6つが1行に並ばない幅では3つずつの2行にする。max-width は、フレームと同じ間隔になる幅 */
.count-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); justify-items: center; row-gap: 16px; width: 100%; max-width: 996px; }
@container (min-width: 52rem) { .count-list { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
.count { display: flex; align-items: flex-end; gap: 10px; }
.count-icon { width: 48px; height: 48px; }
.count-text { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 80px; font-weight: 700; white-space: nowrap; }
.count-number { font-size: 40px; line-height: 1; }
.count-name { font-size: 12px; letter-spacing: 0.01em; }

/* 振り返り画面の見出し・余白と同じ値にする */
.cloud { display: flex; flex-direction: column; gap: 16px; padding: 24px; font-family: "Noto Sans JP", system-ui, sans-serif; }
.box-heading { font-size: 20px; font-weight: 700; line-height: 1.18; }
/* 言葉は Noto Sans JP の太字で形を測って置いたので、同じ書体で描く */
.cloud-words { display: block; width: 100%; max-width: ${CLOUD_AREA[0]}px; height: auto; margin: 0 auto; font-family: "Noto Sans JP", system-ui, sans-serif; font-weight: 700; }

.slide { display: flex; align-items: flex-start; gap: 32px; }
/* 最後のまとまりも、上端をいま見ているスライドを決める線まで動かせるようにする */
.slide:last-of-type { min-height: calc(100vh - 12px - 96px); }
/* 一覧がスライドより長いときに、一覧を読み進めても見出しの行とスライドと吹き出しが画面に残るようにする */
.slide-side { position: sticky; top: 16px; flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px; }
/* 文章のない「！」がないスライドでも高さを保ち、まとまりごとに画像の上端の位置をそろえる */
.slide-heading { display: flex; align-items: center; justify-content: space-between; column-gap: 16px; min-height: 32px; font-weight: 700; }
/* 「/ 12」の前の間は字の空白で取り、文字として読んだときも「3 / 12」になるようにする */
.slide-number { white-space: nowrap; }
.slide-number-current { font-size: 20px; }
.slide-number-total { font-size: 14px; color: #7f7f7f; }
/* 数の組が1行に入らない幅では、組を縮めずに折り返す */
.textless-counts { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 4px 12px; }
.textless-count { display: flex; align-items: center; gap: 4px; font-size: 16px; }
.textless-icon { width: 24px; height: 24px; }
.slide-frame { border: 1px solid #777777; }
.slide-canvas { position: relative; }
.slide-image { width: 100%; height: auto; }

.marker, .callout { position: absolute; filter: drop-shadow(0 4px 2px rgb(0 0 0 / 0.25)); }
.marker { width: 16px; height: 16px; border-radius: 50%; transform: translate(-50%, -50%); }
/* 吹き出しの下の「○」の中心が「！」の位置に来るように、アイコンの幅の半分と、アイコンと「○」の高さから「○」の半径を引いた分だけずらす */
.callout { display: flex; align-items: flex-start; gap: 20px; width: max-content; transform: translate(-30px, -78px); }
.marker[aria-pressed="true"], .callout[aria-pressed="false"] { display: none; }
/* 吹き出しを出している間は、ほかの「○」を薄くして吹き出しを目立たせる。振り返り画面と同じ値にする */
.page:has(.callout[aria-pressed="true"]) .marker { opacity: 0.3; }
/* 選んだ吹き出しが、DOM で後ろにある「○」に隠れないようにする */
.callout[aria-pressed="true"] { z-index: 1; }
.callout-pin { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.callout-icon { width: 60px; height: 60px; }
.callout-dot { width: 16px; height: 16px; border-radius: 50%; }
.callout-text { display: flex; align-items: center; min-height: 60px; max-width: 320px; padding: 12px 16px 12px 24px; border-radius: 5px; background: #2c2c2c; font-size: 16px; overflow-wrap: anywhere; }

/* 上の余白は見出しの行（min-height 32px）と画像との間（12px）の分で、一覧の上端を画像の上端にそろえる */
.rows { display: flex; flex-direction: column; gap: 12px; flex-shrink: 0; width: 424px; margin-top: 44px; padding: 16px; border: 1px solid #3e3d45; border-radius: 12px; background: #2c2c2c; }
/* 出す「！」がないスライドは、枠を出さず幅だけ空けて、スライドの画像の大きさをほかのまとまりとそろえる */
.rows-space { flex-shrink: 0; width: 424px; }
.row { display: flex; align-items: flex-start; gap: 12px; width: calc(100% + 8px); padding: 4px; margin: -4px; border-radius: 8px; }
.row[aria-pressed="true"] { background: #404040; }
.row-icon { width: 36px; height: 36px; }
.row-text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.row-meta { display: flex; align-items: baseline; gap: 6px; }
.row-name { font-size: 11px; letter-spacing: 0.05em; }
.row-time { font-size: 8px; letter-spacing: 0.05em; }
.row-body { font-size: 18px; font-weight: 700; line-height: 1.5; letter-spacing: 0.1em; overflow-wrap: anywhere; }
/* 文章との間はフレームの 10px。row-text の gap の 4px に足す */
.reactions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.reaction { display: flex; align-items: center; gap: 4px; padding: 3px 6px 3px 3px; border-radius: 6px; background: #3e3d45; font-size: 12px; }
.reaction-icon { width: 20px; height: 20px; }

/* 印刷はブラウザーの「PDF に保存」で PDF にするためのもの。HTML 出力の md の「印刷」にしたがう */
@page { size: A4 landscape; margin: 10mm; }
@media print {
  html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .layout { display: block; }
  .band { display: none; }
  .print-title { display: flex; flex-direction: column; margin-bottom: 8px; }
  .page { padding: 0; gap: 24px; }
  /* A4 横の1ページ目に、発表名からワードクラウドまでが収まるよう、余白を詰める */
  .summary { gap: 16px; break-inside: avoid; }
  .cloud { gap: 12px; padding: 20px 24px; }
  .slide { break-before: page; }
  .slide:last-of-type { min-height: 0; }
  .slide-side { position: static; }
  .callout { display: none; }
  .marker[aria-pressed="true"] { display: block; }
  .page:has(.callout[aria-pressed="true"]) .marker { opacity: 1; }
  .row { break-inside: avoid; }
}
`;
