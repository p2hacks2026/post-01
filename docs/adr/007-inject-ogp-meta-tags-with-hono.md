# 聴講者向け URL の OGP は、Hono が index.html に meta タグを差し込んで出す

## 状態

有効

## 背景

聴講者向け URL を Discord や X に貼ったときに、発表ごとのタイトルを出したい。フロントエンドは SPA なので（[002](002-build-frontend-as-vite-react-spa.md)）、そのままではどの URL でも同じ `index.html` が返り、発表ごとの内容を出せない。OGP の画像のデザインは決まっていない。

## 決めたこと

聴講者向け URL へのアクセスだけ、静的ファイルより先に Hono が受け取り、`index.html` に meta タグを差し込んで返す。

- 聴講者向け URL のパスを `assets.run_worker_first` に指定する。ほかのパスは静的ファイルをそのまま配信する
- Hono は `ASSETS` バインディングから `index.html` を取得し、`<head>` に置いた目印のコメントを meta タグに置き換える
- 差し込むのは発表ごとの `og:title` と `og:description`
- 発表のタイトルはユーザーが入力した文字なので、差し込む前に HTML のエスケープをする

`og:image` の出し方は、画像のデザインが決まってから別の ADR で決める。

## 理由

- 特定のパスだけ Worker を先に動かす設定と、Worker から静的ファイルを取得する方法が Static Assets にある（[Static Assets の Binding](https://developers.cloudflare.com/workers/static-assets/binding/)）
- SPA のまま、OGP が要るパスだけをサーバーで処理できる。SSR のフレームワークを入れずに済む
- 文字列の置き換えは、Workers 以外のランタイムでもそのまま動く

## 検討したほかの案

### HTMLRewriter

Workers のランタイムにある HTML を書き換える API。Google Cloud に移すときに、移行先のランタイムで使えるとは限らないので採用しなかった。移行先での対応状況は確かめていない。
