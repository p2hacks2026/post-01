# Preview 用のリソースは1組を全 PR で共有し、D1 のマイグレーションは `main` に追従させる

## 状態

有効

## 背景

PR ごとに Preview を作る（[013](013-deploy-main-to-production-and-preview-each-pull-request.md)）。Preview のバインディングは本番から継承されず、どのリソースにつなぐかを `previews` ブロックで決める。D1 や R2 は、同じリソースにつないだ Preview どうしでデータを共有する。Durable Objects は、Preview ごとに名前空間とストレージが自動で分かれる（[Resources and isolation](https://developers.cloudflare.com/workers/previews/resources/)）。

Durable Objects、D1、R2 を使うかどうかは、まだ決めていない（[001](001-run-on-cloudflare-workers.md)）。使うことにしたときに Preview 用のリソースをいくつ用意するかと、D1 のマイグレーションをいつどのデータベースに適用するかは、デプロイの手順に関わる。そのため、これらを使うと決める前に決めておく必要があった。

## 決めたこと

### リソースの持ち方

- D1 や R2 のように自動では分かれないリソースは、本番用と Preview 用の2組を用意する
- Preview 用のリソースは1組だけにして、すべての PR の Preview で共有する
- 環境変数とシークレットも、本番用と Preview 用の2組にする
- Durable Objects は、Preview ごとに自動で分かれる仕組みをそのまま使う

### D1 のマイグレーション

- `main` に push されたときに、本番用と Preview 用の両方のデータベースにマイグレーションを適用する
- 本番用のデータベースへのマイグレーションは、Worker をデプロイする前に適用する
- Preview 用のデータベースにマイグレーションを適用するジョブは、本番のデプロイのジョブと分ける
- PR に push されても、Preview 用のデータベースにマイグレーションは適用しない
- PR のマイグレーションを Preview で確かめたいときは、GitHub Actions の手動実行（`workflow_dispatch`）でブランチを選び、Preview 用のデータベースに適用する
- Preview 用のデータベースを `main` の状態に戻す操作も、手動実行で用意する。テーブルをすべて消して、`main` のマイグレーションを適用し直す
- 手動実行でマイグレーションを適用する先は、Preview 用のデータベースに固定する

## 理由

### リソースの持ち方

- Previews のドキュメントは、Preview 用の D1 のデータベースを1つ用意して、すべての Preview で共有する形を基本にしている（[D1 migrations](https://developers.cloudflare.com/workers/previews/resources/#d1-migrations)）
- PR ごとにリソースを作るには、リソースを作る、`previews` ブロックのつなぎ先を書き換える、PR が閉じられたらリソースを消す、という処理をワークフローに書く必要がある。D1 のデータベースは、無料プランでは1アカウントにつき10個までである（[Limits](https://developers.cloudflare.com/d1/platform/limits/)）
- Preview 用のシークレットは、`wrangler preview base-config secret put` で1回入れると、新しく作る Preview のすべてに入る（[Configuration](https://developers.cloudflare.com/workers/previews/configuration/#secrets)）
- 手元で開発サーバーを動かすとき、バインディングは既定で、手元のマシンに再現されたリソースにつながる（[Local development](https://developers.cloudflare.com/workers/local-development/)）。手元の開発のために3組目のリソースを用意する必要はない

### D1 のマイグレーション

- `wrangler d1 migrations apply` は、まだ適用していないマイグレーションだけを適用し、適用したものを `d1_migrations` テーブルに記録する。マイグレーションのコマンドは作成、一覧、適用の3つで、適用したものを取り消すコマンドはない（[Migrations](https://developers.cloudflare.com/d1/reference/migrations/)）
- PR に push されるたびに共有のデータベースへ適用すると、マージされなかった PR の変更がデータベースに残り、`main` のマイグレーションと食い違うと考えた。試してはいない
- `main` のマイグレーションだけを自動で適用すれば、Preview 用のデータベースには、本番用と同じマイグレーションが同じ順で適用される
- `workflow_dispatch` のワークフローは、実行するブランチを選べる。実行できるのは、リポジトリに書き込める人だけである（[Manually running a workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)）
- 手動で適用したマイグレーションのファイル名がマージまでに変わると、`main` に push されたときに、まだ適用していないマイグレーションとして扱われる。同じ変更をもう一度適用しようとして失敗すると考えた。試してはいない。この失敗で本番のデプロイが止まらないよう、ジョブを分ける
- ドキュメントによると、マイグレーションの適用が失敗すると、そのマイグレーションは巻き戻され、その前のマイグレーションまでが適用された状態で残る（[d1 migrations apply](https://developers.cloudflare.com/workers/wrangler/commands/d1/#d1-migrations-apply)）。これは確かめていない

## 検討したほかの案

### PR ごとに専用のリソースを作る

PR ごとに D1 のデータベースや R2 のバケットを作れば、PR どうしでデータもスキーマも分かれる。ワークフローでリソースを作り、`previews` ブロックのつなぎ先を書き換え、PR が閉じられたらリソースを消す必要がある。D1 のデータベースは無料プランで10個までなので、同時に開ける PR の数にも上限ができる。

マイグレーションを含む PR にだけ、専用のデータベースを作る案も考えた。手動実行で足りると判断して、採用しなかった。

### PR に push されるたびに、Preview 用のデータベースへ自動でマイグレーションを適用する

ワークフローは単純になる。レビューの途中で書き直した SQL や、マージされなかった PR の変更が共有のデータベースに残ると考えて、採用しなかった。

### PR のコメントで指示してマイグレーションを適用する

コメントの内容を解析し、指示した人の権限を確かめる処理を、ワークフローに書くことになる。`workflow_dispatch` なら、ブランチの選択と権限の確認が GitHub の機能で済む。コメントで指示する案は採用しなかった。
