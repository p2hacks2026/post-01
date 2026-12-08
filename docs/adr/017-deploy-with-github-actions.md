# デプロイは GitHub Actions で実行する

## 状態

有効

## 背景

本番のデプロイと、PR ごとの Preview の作成と削除（[016](016-deploy-main-to-production-and-preview-each-pull-request.md)）を、push や PR をきっかけに自動で実行したい。実行する場所の候補は、GitHub Actions と Cloudflare の Workers Builds だった。

## 決めたこと

- 本番のデプロイ、Preview の作成と更新、Preview の削除は、GitHub Actions のワークフローで実行する
- Cloudflare の API トークンとアカウント ID は、GitHub のリポジトリのシークレットに置く
- Workers Builds は使わない

## 理由

- ワークフローの定義がリポジトリにあるので、デプロイの手順の変更を PR でレビューできる。Workers Builds では、ビルドコマンド、デプロイコマンド、対象のブランチなどの設定を Cloudflare の側に持つ（[Configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)）
- Preview を PR の単位で扱える。GitHub Actions は PR が開かれたとき、更新されたとき、閉じられたときに動かせるので、Preview に PR の番号で名前を付け、PR が閉じられたときに消せる（[Examples](https://developers.cloudflare.com/workers/previews/examples/)）。Workers Builds の Preview のビルドは、本番のブランチ以外への push ごとに動く（[Build branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)）
- デプロイの前後に手順を足せる。データベースのマイグレーションをデプロイの前に適用する、手動で実行するワークフローを用意する、といった使い方をする（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）
- GitHub Actions では、アカウントの API トークンを使える。このトークンは特定のユーザーに結び付かない（[Account API tokens](https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens/)）。Workers Builds で使えるのは、今のところユーザーのトークンだけである（[Configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#api-token)）
- このリポジトリのほかの自動化も GitHub Actions で動いている

## 検討したほかの案

### Workers Builds

リポジトリを Worker につなぐと、push のたびに Cloudflare の側でビルドとデプロイが動く。本番のブランチ以外への push では Preview が作られ、PR に URL がコメントされる（[Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)、[Build branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)）。ワークフローを書く必要がなく、GitHub に API トークンを置かなくて済む。上の理由で採用しなかった。
