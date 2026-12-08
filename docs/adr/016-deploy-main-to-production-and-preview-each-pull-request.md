# 本番は `main` に push されたときにデプロイし、PR ごとに Workers Previews で確認用の環境を作る

## 状態

有効

## 背景

フロントエンドと API は1つの Worker から配信する（[001](001-run-on-cloudflare-workers.md)、[002](002-build-frontend-as-vite-react-spa.md)）。マージする前の変更を、本番とは別の URL にデプロイして確かめたい。本番のほかにどんな環境を持ち、それぞれをいつデプロイするかを決める必要があった。

Cloudflare Workers で本番とは別にデプロイする方法には、Previews、Version URL、Wrangler environments の3つがある（[Compare workflows](https://developers.cloudflare.com/workers/previews/compare-workflows/)）。

## 決めたこと

- 本番の Worker は `main` に push されたときに `wrangler deploy` でデプロイする
- PR ごとに Workers Previews で Preview を1つ作る。名前は `pr-<PR の番号>` にする
- Preview は PR に push されるたびに更新し、PR が閉じられたときに消す
- Preview の URL は、ワークフローが PR にコメントして知らせる
- Preview の URL にアクセスの制限はかけない
- Preview 用の設定は `wrangler.jsonc` の `previews` ブロックに書く
- 本番と、PR ごとの Preview のほかに、dev や staging のような常設の環境は作らない

## 理由

- Previews は本番と同じ Worker の下にブランチごとの環境を作る機能で、Preview ごとに URL、変数、シークレット、バインディングを持てる（[Previews](https://developers.cloudflare.com/workers/previews/)）
- Preview の変数、シークレット、バインディングは本番から継承されず、`previews` ブロックに書いたものだけが使われる（[Configuration](https://developers.cloudflare.com/workers/previews/configuration/)）。本番のリソースを `previews` ブロックに書かないかぎり、Preview は本番のリソースにつながらない
- Durable Objects は Preview ごとに名前空間とストレージが自動で分かれる（[Resources and isolation](https://developers.cloudflare.com/workers/previews/resources/)）
- 公式ドキュメントは本番に出す前の確認には Previews を使うよう勧めている（[Compare workflows](https://developers.cloudflare.com/workers/previews/compare-workflows/)）
- 無料プランで持てる Preview は Worker 1つにつき100個までで、超えると、デプロイされてから最も時間がたった Preview が自動で消される（[Previews](https://developers.cloudflare.com/workers/previews/)）。使い終わった Preview を残さないよう、PR が閉じられたときに消す
- Preview の URL は、既定で誰でも開ける。`workers.dev` の Preview の URL の応答には、検索エンジンに登録させないための `X-Robots-Tag: noindex` ヘッダーが付く。アクセスを制限するには、Cloudflare Access を設定する（[Previews](https://developers.cloudflare.com/workers/previews/)）
- Cloudflare Vite plugin がビルドで出力する設定ファイルに `previews` ブロックが残ることを確かめた。`wrangler.jsonc` に `previews` ブロックを足して `vite build` を実行し、`dist/prex/wrangler.json` を見た
- `wrangler preview` コマンドは、使っている wrangler 4.171.1 では open beta と表示される。このコマンドで、Cloudflare Vite plugin のビルドの出力から Preview を作れることを確かめた
- 本番にデプロイしていない Worker でも Preview を作れる（[Get started](https://developers.cloudflare.com/workers/previews/get-started/)）。本番にデプロイする前に Preview を作り、Preview の URL が応答を返すことを確かめた

## 検討したほかの案

### Wrangler environments で常設の dev 用 Worker を作る

`env.dev` を定義すると、`prex-dev` のような別の名前の Worker としてデプロイできる（[Environments](https://developers.cloudflare.com/workers/wrangler/environments/)）。変数とバインディングは環境に継承されないので、環境ごとに書き直すことになる（[Configuration](https://developers.cloudflare.com/workers/wrangler/configuration/#non-inheritable-keys)）。Cloudflare Vite plugin では環境をビルドのときに `CLOUDFLARE_ENV` で選ぶので、環境ごとにビルドが要る（[Cloudflare Environments](https://developers.cloudflare.com/workers/vite-plugin/reference/cloudflare-environments/)）。`CLOUDFLARE_ENV=dev` でビルドすると、出力の Worker の名前が `prex-dev` になることを確かめた。

確かめたいのは PR ごとの変更である。PR が閉じられたあとも残り続ける環境は要らないと判断して、採用しなかった。

### エイリアスを付けた Version URL を PR ごとに作る

`wrangler versions upload --preview-alias` を使うと、アップロードしたバージョンに名前の付いた URL ができる。Version URL で動くバージョンは本番のリソースを使う。公式ドキュメントは、ブランチや PR の確認にはこの方法を使わず、Previews に移るよう書いている（[Compare workflows](https://developers.cloudflare.com/workers/previews/compare-workflows/)）。本番のデータに触れずに確かめたいので、採用しなかった。
