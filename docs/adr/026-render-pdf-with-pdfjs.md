# PDF は pdf.js でブラウザーの canvas に描画する

## 状態

有効

## 背景

スライドの PDF をブラウザーで読み込み、ページごとに描画するライブラリを決める必要があった。PDF の描画はブラウザーで行う（[002](002-build-frontend-as-vite-react-spa.md)）。描画したページは、スライドの一覧に出す小さな画像と、選んでいるスライドの大きな表示の両方に使う。ページ数を取得することと、PDF として読み込めないファイルを見分けることも要る。

## 決めたこと

- PDF の読み込みと描画には、Mozilla の [pdf.js](https://mozilla.github.io/pdf.js/) を使う。npm のパッケージは `pdfjs-dist` である
- pdf.js を呼ぶコードは `src/features/pdf/` に置く（[013](013-split-frontend-into-routes-screens-features-components.md)）。ほかのディレクトリは、PDF の読み込みと描画を `src/features/pdf/` を通して行う
- ページは `<canvas>` に描画する。文字を選べるようにするテキストレイヤーと、リンクなどの注釈のレイヤーは使わない
- PDF を解析する worker のファイル（`pdfjs-dist/build/pdf.worker.min.mjs`）は、`new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url)` で URL を取得して pdf.js に渡す。Vite がこの書き方を見つけて、worker のファイルをビルドの出力に別のファイルとして入れる

`pdfjs-dist` には、PDF にフォントが埋め込まれていないときに使う CMap（`cmaps/`）と標準フォント（`standard_fonts/`）、一部の画像形式を展開する wasm（`wasm/`）が付いている。これらは配信していない。これらが要る PDF がどう表示されるかは確かめていない。

## 理由

- ページ数の取得（`numPages`）、大きさを指定した描画（`getViewport` と `render`）、読み込めない PDF で失敗する Promise があり、必要なことが `pdfjs-dist` だけでできる。`pdfjs-dist` の型定義で確かめた
- `pdfjs-dist` の本体（`pdf.min.mjs`）は 464KB、worker（`pdf.worker.min.mjs`）は 1.2MB である。worker のファイルがビルドの出力に入り、その URL が pdf.js に渡ることは、`bun run build` の出力で確かめた。開発サーバーでも URL が `node_modules` の中のファイルを指すことを確かめた
- 3 ページの PDF を開発サーバーの画面で読み込み、ページ数の取得、幅を変えた描画、ページの切り替えが動くことを確かめた。確かめたブラウザーは Chromium だけである

## 検討したほかの案

### react-pdf

[react-pdf](https://github.com/wojtekmaj/react-pdf) は、pdf.js を React のコンポーネントで包んだライブラリである。`react-pdf` 11.1.0 は `pdfjs-dist` 6.5.438 に依存している（`npm view react-pdf dependencies` で確かめた）。必要なのは canvas への描画だけで、`pdfjs-dist` を直接呼ぶコードが短く済むので、依存を増やさないほうを選んだ。

### PDFium を WebAssembly で動かす

`@embedpdf/pdfium` のように、Chrome の PDF エンジンである PDFium を WebAssembly にしたパッケージがある。`@embedpdf/pdfium` 2.15.1 は展開後の大きさが 7.5MB である（`npm view` で確かめた）。pdf.js より配信するファイルが大きくなると推測して、採用しなかった。描画の品質と速さは比べていない。
