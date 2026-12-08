# Storybook は別の Worker としてアプリと同じ流れでデプロイする

## 状態

有効

## 背景

Storybook はビルドした静的ファイルを公開し、URL を知っていればログインなしで開けるようにする（[027](027-write-screen-stories-only-for-states-hard-to-reproduce.md)）。アプリは、`main` に push されたときに本番へデプロイし、PR ごとに Workers Previews で Preview を作る（[016](016-deploy-main-to-production-and-preview-each-pull-request.md)）。デプロイは GitHub Actions で実行し、Cloudflare の API トークンとアカウント ID はリポジトリのシークレットに入っている（[017](017-deploy-with-github-actions.md)）。Storybook をどこに、いつデプロイするかを決める必要があった。

## 決めたこと

- Storybook は、静的ファイルだけを配信する `prex-storybook` という Worker としてデプロイする。設定は `wrangler.storybook.jsonc` に書く
- アプリと同じく、`main` に push されたときに本番へデプロイし、PR ごとに `pr-<PR の番号>` という名前の Preview を作る。PR が閉じられたときに Preview を消す
- アプリと同じワークフローの、同じジョブの中でデプロイする。PR へのコメントは 1 つにまとめ、アプリと Storybook の 2 つの URL を書く

Storybook のビルドとデプロイの分だけ、アプリのデプロイのジョブが長くなる。

## 理由

- アプリと同じ仕組みなので、Cloudflare のアカウント、シークレット、ワークフローの書き方をそのまま使える
- PR ごとに Preview があれば、デザインの担当者が、マージする前の部品や画面の stories を確かめられる
- Workers は、Worker のコードを書かずに静的ファイルだけを配信できる（[Static Assets](https://developers.cloudflare.com/workers/static-assets/)）。`wrangler deploy --dry-run` で、`storybook-static/` を読み込めることを確かめた
- アプリの Worker に Storybook を混ぜると、アプリの URL の下に Storybook のパスができ、アプリのビルドとも絡む。別の Worker なら、互いの設定に影響しない
- PR へのコメントは `--edit-last` で最後のコメントを書き換えている。別々のジョブが同じ方法でコメントすると、互いに上書きする。1 つのジョブにまとめれば、コメントも 1 つで済む

## 検討したほかの案

### アプリの Worker の `/storybook` の下で配信する

Worker が 1 つで済むが、Storybook のビルドの出力をアプリの静的ファイルに混ぜる手順が要る。アプリの SPA のルーティングとパスが重ならないようにする手間もあるので、採用しなかった。

### Chromatic などの Storybook の公開サービスを使う

新しいサービスのアカウントとトークンを用意することになる。Cloudflare で足りるので、採用しなかった。

### Storybook を別のジョブでデプロイする

アプリと並行して動くので速いが、PR へのコメントを分けるか、URL をまとめるジョブを足すことになる。手元では Storybook のビルドが 2 秒ほどで終わり、ジョブを分けるほどの時間ではないので、採用しなかった。
