# 手元の開発で使う値は `.env` に置き、Worker に渡すシークレットの名前は `secrets.required` に書く

## 状態

有効

## 背景

手元の開発で使う値には、Vite の設定が読むものと、Worker のシークレットの2種類がある。Vite の設定が読む値は開発サーバーのポート（`PORT`）で、`.env` に置いている。Worker のシークレットを手元でどのファイルに置くかを決める必要があった。

Wrangler と Cloudflare Vite plugin は、手元の開発で使うシークレットを `.dev.vars` か `.env` から読む（[Environment variables](https://developers.cloudflare.com/workers/development-testing/environment-variables/)）。`.env` から読む場合、何も設定しなければ、`.env` に書いたキーは `PORT` も含めてすべて Worker の `env` に入る。

## 決めたこと

- 手元の開発で使う値は、Vite の設定が読むものも Worker のシークレットも `.env` に置く。`.dev.vars` は使わない
- Worker に渡すシークレットの名前は `wrangler.jsonc` の `secrets.required` に書く
- `.env*` と `.dev.vars*` は `.gitignore` で除外する。`.env.example` だけはコミットする

## 理由

- `.dev.vars` を使うと値を置くファイルが `.env` と `.dev.vars` の2つになり、`.env` だけにすると1つで済む
- Cloudflare のドキュメントは `.dev.vars` と `.env` のどちらか一方を使うように書いている。どちらを勧めるかは書いていない（[Environment variables](https://developers.cloudflare.com/workers/development-testing/environment-variables/)）
- `secrets.required` を書くと、Worker の `env` に入るのはそこに書いた名前だけになる（[Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)）。`.env` に `PORT` と `FOO` を書いて確かめた。`secrets.required` が `["FOO"]` のとき、開発サーバーで動く Worker の `env` のキーは `FOO` だけだった。`[]` のときは何も入らなかった
- `wrangler types` は `Env` の型も `secrets.required` に書いた名前から作る。`.env` があるかどうかで型が変わらないことを確かめた
- `secrets.required` に書いた名前が `.env` にないと、開発サーバーの起動時に警告が出ることを確かめた
- ドキュメントによると、`secrets.required` に書いたシークレットが Worker に設定されていなければ、`wrangler deploy` は失敗する（[Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)）。これは確かめていない
- ドキュメントは `.dev.vars*` と `.env*` を `.gitignore` に足すように書いている（[Environment variables](https://developers.cloudflare.com/workers/development-testing/environment-variables/)）。`.dev.vars` があると Wrangler は `.env` を読まない。`.dev.vars` がコミットされるとほかの人の手元でも `.env` が読まれなくなるので、使わない `.dev.vars*` も除外する

## 検討したほかの案

### Worker のシークレットを `.dev.vars` に置く

`.dev.vars` があると、Wrangler は `.env` を読まない（[Environment variables](https://developers.cloudflare.com/workers/development-testing/environment-variables/)）。空の `.dev.vars` を置くと、`wrangler types` が作る型から `PORT` が消えることを確かめた。開発サーバーでは確かめていない。値を置くファイルが2つになるので採用しなかった。
