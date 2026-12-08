# フォントの LINE Seed JP は Fontsource のパッケージで取り込み、Worker の静的ファイルとして配信する

## 状態

有効

## 背景

Figma のデザインは、画面の文字に LINE Seed JP を使っている。アプリの既定のフォントを LINE Seed JP にするために、フォントのファイルをどこから配信するかを決める必要があった。

- LINE Seed JP は SIL Open Font License 1.1 で公開されていて、フォントのファイルを自分たちのアプリと一緒に配布してよい（[LINE Seed](https://seed.line.me/index_jp.html)）
- 日本語のフォントはファイルが大きいので、1 つのファイルにまとめて読み込むと、最初に文字が出るまでが遅くなる
- フロントエンドは Cloudflare Workers の静的ファイルとして配信している（[001-run-on-cloudflare-workers.md](001-run-on-cloudflare-workers.md)）

## 決めたこと

- npm の [`@fontsource/line-seed-jp`](https://www.npmjs.com/package/@fontsource/line-seed-jp) を依存に入れ、`src/styles/index.css` からウェイトごとの CSS を読み込む。Vite がフォントのファイルをビルドの出力に含め、ほかの静的ファイルと同じく Worker から配信する
- 読み込むウェイトは、Figma のデザインで使っている 400 と 700 だけにする。パッケージには 100 と 800 もあるが読み込まない
- Tailwind の `@theme` で `--font-sans` を `"LINE Seed JP", sans-serif` にする。フォントを読み込めなかったときや読み込み中は、ブラウザの既定のゴシック体で表示する

## 理由

- Fontsource のパッケージは、フォントを文字の範囲ごとに 100 個あまりの woff2 に分け、`unicode-range` を付けた `@font-face` を出す。ブラウザは画面に出る文字を含むファイルだけを取りに行くので、日本語のフォントでも最初の読み込みが小さくなる。手元でビルドして、2 つのウェイトで woff2 が 234 個出力されることを確かめた
- フォントのファイルが同じ Worker から配信されるので、外部のサービスに頼らず、デプロイしたバージョンとフォントが常に一致する
- 静的ファイルへのリクエストは無料で、回数の上限もない。Worker のバージョンごとのファイル数の上限は無料プランで 20,000 個、1 ファイルの上限は 25 MiB で、ビルドの出力（477 個）は収まる（[Billing and limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)、[Limits](https://developers.cloudflare.com/workers/platform/limits/)）
- バージョンは `bun.lock` で固定されるので、フォントが更新されて見た目が変わるのは、依存を上げたときだけになる

`@font-face` の宣言が多いぶん、ビルドした CSS は約 290 kB（gzip で約 140 kB）になる。この CSS は最初の表示に必要なので、気になるようになったら読み込み方を見直す。

## 検討したほかの案

### Google Fonts から読み込む

Google Fonts でも LINE Seed JP を配信していて、`unicode-range` で分けて配信する点は同じである。ただし外部のドメインへの接続が増え、ほかの静的ファイルと別のところから配信されるので採用しなかった。

### フォントのファイルをリポジトリに直接置く

LINE Seed の配布元からダウンロードしたファイルをそのまま置くと、文字の範囲で分けたファイルを自分で作る必要がある。Fontsource のパッケージで同じことができるので採用しなかった。
