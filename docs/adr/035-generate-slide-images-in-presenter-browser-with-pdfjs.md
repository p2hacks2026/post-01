# スライドの画像は、PDF を取り込むときに発表者のブラウザーが PDF.js で作る

## 状態

有効

## 背景

スライドは、ページごとの WebP の画像で配信する（[034](034-deliver-slides-as-per-page-webp-images.md)）。PDF からこの画像をどこで、何を使って作るかを決める必要があった。

API は Cloudflare Workers で動かしている（[001](001-run-on-cloudflare-workers.md)）。Workers のプランは無料プランである。

## 決めたこと

- 画像は PDF を取り込むときに、取り込みをする発表者のブラウザーで作る
- PDF の描画には PDF.js を使う。ページを canvas に描き、canvas から WebP に書き出す
- 書き出した結果が WebP でなかったときは、その PDF を取り込まない
- 取り込みの途中で失敗したときの扱いと、PDF を入れ直したときの古いファイルの扱いは、この ADR では決めない

## 理由

- PDF.js の例は、PDF のページをブラウザーの canvas に描いている（[Examples](https://mozilla.github.io/pdf.js/examples/)）
- Chrome 158 のヘッドレスモードと PDF.js 6.5.438 で、[034](034-deliver-slides-as-per-page-webp-images.md) で大きさを測った2つの PDF のページを長辺1920pxの canvas に描き、`toBlob` で WebP に書き出した。どのページも、書き出した結果の形式は `image/webp` だった
- このとき、73ページの PDF から表示用と一覧用の2段階を作るのに、約9秒かかった。描画が約1秒、書き出しが約8秒だった。手元の Mac 1台で測った値である
- Chrome で作った4ページの日本語の PDF を同じ方法で画像にした。漢字、かな、半角カナ、丸数字、明朝体が描けていることを、書き出した画像を見て確かめた。この PDF はフォントを埋め込んでいる。フォントを埋め込んでいない PDF は試していない
- `toBlob` は、指定した形式に対応していないと、PNG で書き出す（[HTMLCanvasElement: toBlob()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)）。MDN の互換性のデータでは、`image/webp` の指定に Chrome 50 と Firefox 96 以降が対応していて、Safari は対応していない（[browser-compat-data](https://github.com/mdn/browser-compat-data/blob/main/api/HTMLCanvasElement.json)）。Firefox と Safari では試していない
- 取り込みは発表者だけがする操作である。発表者が取り込みに使うブラウザーは、WebP を書き出せるものに限ってよいと判断した
- PDF.js 6.5.438 のファイルは、gzip で圧縮して、本体が約133KB、ワーカーが約370KBだった。取り込みをする画面だけが読み込めば、ほかの画面の読み込みは増えないと判断した。試してはいない

## 検討したほかの案

### Worker の中で作る

Workers の無料プランでは、CPU 時間は1リクエストにつき10msまでである（[Limits](https://developers.cloudflare.com/workers/platform/limits/)）。Workers が対応している Web 標準の API の一覧に、canvas の API は載っていない（[Web standards](https://developers.cloudflare.com/workers/runtime-apis/web-standards/)）。Worker の中で PDF を画像にするのは難しいと判断して、採用しなかった。試してはいない。

### WebP のエンコーダーをブラウザーに読み込ませる

WebAssembly のエンコーダーを使えば、canvas から WebP を書き出せないブラウザーでも画像を作れる。依存が1つ増える。発表者が取り込みに使うブラウザーを限ってよいと判断したので、採用しなかった。試してはいない。
