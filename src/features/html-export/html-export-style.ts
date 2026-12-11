import { CLOUD_AREA } from "./cloud-area";

// 寸法と色は Figma の HTML 出力のフレーム（node 624:9797）にしたがう。
// ファイルは単独で開くので、アプリの Tailwind のテーマは使えず、値をここに直接書く
export const HTML_EXPORT_STYLE = `
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0;
  background: #1e1e1e;
  color: #eeeeee;
  /* TODO: ファイルで使うフォントは md に書かれていない。決まるまでは、フォントをファイルに入れず開いた端末のフォントで出す */
  font-family: system-ui, sans-serif;
}
h1, h2, p, ol, ul { margin: 0; padding: 0; }
ol, ul { list-style: none; }
button { margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: inherit; cursor: pointer; }
img { display: block; }
.icon { display: block; flex-shrink: 0; background: center / contain no-repeat; }

.page { max-width: 1440px; margin: 0 auto; padding: 43px 36px 96px; display: flex; flex-direction: column; gap: 40px; }

.header { display: flex; flex-direction: column; font-weight: 700; overflow-wrap: anywhere; }
.presentation-name { font-size: 32px; }
.presenter-name { font-size: 24px; color: #b6b6b6; }
.presentation-time { margin-top: 21px; font-size: 20px; letter-spacing: 0.04em; }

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

.cloud { display: flex; flex-direction: column; gap: 32px; padding: 48px; }
.box-heading { font-size: 16px; font-weight: 700; line-height: 1.18; }
/* 言葉は Noto Sans JP の太字で形を測って置いたので、同じ書体で描く */
.cloud-words { display: block; width: 100%; max-width: ${CLOUD_AREA[0]}px; height: auto; margin: 0 auto; font-family: "Noto Sans JP", system-ui, sans-serif; font-weight: 700; }

.slide { display: flex; align-items: flex-start; gap: 32px; }
/* 一覧がスライドより長いときに、一覧を読み進めてもスライドと吹き出しが画面に残るようにする */
.slide-frame { position: sticky; top: 16px; flex: 1; min-width: 0; border: 1px solid #777777; }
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

.rows { display: flex; flex-direction: column; gap: 16px; flex-shrink: 0; width: 424px; padding: 16px 56px; border: 1px solid #3e3d45; border-radius: 12px; background: #2c2c2c; }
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
`;
