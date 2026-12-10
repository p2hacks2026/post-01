# デプロイの流れ

このアプリは、`prex` という Worker として Cloudflare Workers にデプロイする。デザインの確認に使う Storybook は、静的ファイルだけを配信する `prex-storybook` という別の Worker としてデプロイする。どちらの Worker も、デプロイ先は本番と PR ごとの Preview の2種類で、GitHub Actions が同じワークフローの中でデプロイする。ワークフローは `.github/workflows/deploy.yml` と `.github/workflows/preview.yml` にある。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/deploy-flow-dark.png">
  <img src="images/deploy-flow.png" alt="開発者が push した PR から GitHub Actions が Preview を作り、main にマージされた変更を GitHub Actions が本番にデプロイする流れの図" width="1000">
</picture>

図の線は3種類ある。青い実線は変更が本番に届くまでの流れ、破線は Preview を作る流れ、灰色の実線は Worker がつなぐリソースを表す。

## 環境

| 環境 | URL | デプロイされるとき | つなぐリソース |
| --- | --- | --- | --- |
| 本番 | `prex.<サブドメイン>.workers.dev` | `main` に push されたとき | 本番用 |
| Preview | `pr-<PR の番号>-prex.<サブドメイン>.workers.dev` | PR が開かれたときと、PR に push されたとき | Preview 用 |
| 手元の開発サーバー | `http://localhost:8100` | `bun run dev` を実行したとき | 手元のマシンに再現されたもの |

Storybook の URL は、本番が `prex-storybook.<サブドメイン>.workers.dev`、Preview が `pr-<PR の番号>-prex-storybook.<サブドメイン>.workers.dev` になる。デプロイされるときはアプリと同じである。Storybook の設定は `wrangler.storybook.jsonc` に書く。

dev や staging のような常設の環境はない。マージする前の変更は、PR ごとの Preview で確かめる。

## PR を出してからマージされるまで

1. PR を開くと、GitHub Actions がアプリと Storybook のそれぞれに `pr-<PR の番号>` という名前の Preview を作り、2つの URL を PR にコメントする
2. PR に push するたびに、同じ Preview が新しい内容に更新される。URL は変わらない
3. PR が `main` にマージされると、GitHub Actions が本番にデプロイする
4. PR が閉じられると、マージされたかどうかに関わらず、その PR の Preview は消される

fork からの PR で動くワークフローには、リポジトリのシークレットが渡されない。そのため、fork からの PR では Preview は作られない。

## Preview

Preview は、本番と同じ Worker の下に作られる PR ごとの環境で、Cloudflare の Workers Previews という機能を使っている。

- 本番の設定は `wrangler.jsonc` の最上位に、Preview の設定は `previews` ブロックに書く
- Preview は、本番の変数、シークレット、バインディングを継承しない。Preview で使うものは `previews` ブロックに書く
- Preview の URL は、知っていれば誰でも開ける。アクセスの制限はかけていない
- 無料プランで持てる Preview は100個までで、超えると、デプロイされてから最も時間がたったものが自動で消される

## データの分かれ方

本番と Preview は、別のリソースにつなぐ。Preview 用のリソースは1組だけで、どの PR の Preview もこの1組につなぐ。Durable Objects だけは、PR ごとに自動で分かれる。

| 種類 | 本番 | Preview |
| --- | --- | --- |
| Durable Objects | 本番の名前空間 | PR ごとの名前空間。Preview が消されると、データも消える |
| D1、R2 | 本番用のデータベースとバケット | Preview 用のデータベースとバケット。全 PR で共有する |
| 環境変数 | 最上位の `vars` | `previews.vars` |
| シークレット | `wrangler secret put` で入れる | `wrangler preview base-config secret put` で入れる |

Durable Objects は同期に使い、発表の途中で変わる値も保存する（[020](adr/020-sync-with-one-durable-object-per-presentation.md)、[067](adr/067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)）。D1 には、準備で決まる値と「！」を保存する（[067](adr/067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)）。D1 のデータベースは、本番用が `prex`、Preview 用が `prex-preview` である。R2 には元の PDF とスライドの画像を保存する（[036](adr/036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。R2 のバケットも、本番用が `prex`、Preview 用が `prex-preview` である。

Workers AI は、本番も Preview も同じアカウントのものを呼ぶ。バインディングは最上位と `previews` の両方に `ai` として書く。手元の開発サーバーは Workers AI につながない（`vite.config.ts` の `remoteBindings: false`）。Cloudflare にログインしていなくても起動し、文章付きの「！」を送ると、AI の呼び出しが失敗して、文章が1つの言葉になる。AI で言葉を取り出す動きは、PR ごとの Preview で確かめる。テストも Workers AI につながず、呼び出しをモックにする（`vitest.config.ts` の `remoteBindings: false`）（[092](adr/092-extract-reaction-words-with-workers-ai-when-exclamation-arrives.md)）。

Worker のログは `wrangler.jsonc` の `observability` で有効にしている。Workers AI の無料枠を超えて呼び出しが失敗しても画面には出ず、ログの `Failed to extract words` で分かる。

Preview 用の D1 のデータベースと R2 のバケットには、動作の確認で作られたデータが入る。PR が閉じられても残るので、要らなくなったら消す。

Preview 用のシークレットを入れ直しても、すでにある Preview には反映されない。反映されるのは、そのあとに作られた Preview だけである。

## D1 のマイグレーション

表の定義は `worker/db/schema.ts` に書く。定義を変えたら `bun run db:generate` を実行し、`migrations/` にできた SQL を一緒にコミットする。手元のデータベースには `bun run db:migrate` で適用する。

本番用と Preview 用のデータベースには、GitHub Actions が次のように適用する。

| いつ | 適用する先 | 方法 |
| --- | --- | --- |
| `main` に push されたとき | 本番用のデータベース | 自動。Worker をデプロイする前に適用する |
| `main` に push されたとき | Preview 用のデータベース | 自動 |
| PR のマイグレーションを Preview で確かめたいとき | Preview 用のデータベース | 手動。「Preview database」のワークフローで、ブランチと `apply` を選んで実行する |
| Preview 用のデータベースを `main` の状態に戻したいとき | Preview 用のデータベース | 手動。「Preview database」のワークフローで `reset` を選んで実行する。テーブルをすべて消して、`main` のマイグレーションを適用し直す |

自動の適用は `.github/workflows/deploy.yml` に、手動の適用は `.github/workflows/preview-database.yml` にある。

PR に push しただけでは、マイグレーションは適用されない。Preview 用のデータベースは全 PR で共有しているので、ある PR のマイグレーションを手動で適用すると、ほかの PR の Preview もそのスキーマで動く。確かめ終わったら、Preview 用のデータベースを `main` の状態に戻す。戻すと、Preview 用のデータベースのデータは消える。

## デプロイに使う値の置き場所

| 値 | 置き場所 |
| --- | --- |
| Cloudflare の API トークンとアカウント ID | GitHub のリポジトリのシークレット（`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`） |
| 本番の Worker のシークレット | Cloudflare の本番の Worker |
| Preview のシークレット | Cloudflare の Previews の Base configuration |
| 手元の開発で使う値 | `.env` |

## 関係する決定

- [本番は `main` に push されたときにデプロイし、PR ごとに Workers Previews で確認用の環境を作る](adr/016-deploy-main-to-production-and-preview-each-pull-request.md)
- [デプロイは GitHub Actions で実行する](adr/017-deploy-with-github-actions.md)
- [Preview 用のリソースは1組を全 PR で共有し、D1 のマイグレーションは `main` に追従させる](adr/015-share-preview-resources-and-migrate-d1-on-main.md)
- [発表の途中で変わる値と終了した時刻は Durable Object に保存し、準備で決まる値と「！」は D1 に保存する](adr/067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)
- [D1 は Drizzle ORM で読み書きし、マイグレーションは drizzle-kit で作って Wrangler で適用する](adr/038-use-drizzle-for-d1-and-apply-migrations-with-wrangler.md)
- [PDF と画像は R2 に保存し、画像は Worker を通して返す](adr/036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)
- [手元の開発で使う値は `.env` に置き、Worker に渡すシークレットの名前は `secrets.required` に書く](adr/012-keep-local-values-in-dotenv.md)
