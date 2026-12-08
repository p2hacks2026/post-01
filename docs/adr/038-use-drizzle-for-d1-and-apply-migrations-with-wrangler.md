# D1 は Drizzle ORM で読み書きし、マイグレーションは drizzle-kit で作って Wrangler で適用する

## 状態

有効

## 背景

発表のデータは D1 に保存する（[037](037-store-presentation-data-in-d1.md)）。D1 のマイグレーションをいつどのデータベースに適用するかは、先に決めてある（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）。

決める必要があったのは次の4つである。

- D1 を読み書きするコードを何で書くか
- 表の定義で主キーをどう書くか
- マイグレーションの SQL を何で作り、何で適用するか
- データを保存するコードの置き場所。Worker のコードの分け方を決めたときには、決めていなかった（[031](031-split-worker-and-put-shared-code-in-shared.md)）

表の定義を変える PR は、同じ時期に複数出る。

## 決めたこと

- D1 の読み書きは Drizzle ORM で書く
- `drizzle-orm` と `drizzle-kit` は、1.0の rc を使う。バージョンは `package.json` で固定する
- 表の定義は `worker/db/schema.ts` に書く。Drizzle のインスタンスは `worker/db/index.ts` の `createDb` で作る
- 主キーは、表の定義の `primaryKey({ columns: [...] })` で書き、主キーの列に `.notNull()` を付ける。列の `.primaryKey()` は使わない
- `routes` と `durable-objects` のコードは、`worker/db/` を import してよい。`worker/db/` のコードは、`routes` も `durable-objects` も import しない
- マイグレーションの SQL は `drizzle-kit generate` で作り、`migrations/` に置いてコミットする
- マイグレーションは `wrangler d1 migrations apply` で適用する。`drizzle-kit migrate` と `drizzle-kit push` は使わない
- Preview 用のデータベースに適用するときは、`wrangler.preview-migrations.jsonc` を `--config` で渡す
- テストでは、テストのファイルごとに、`migrations/` のマイグレーションをテスト用の D1 に適用する

## 理由

- Drizzle ORM は D1 のバインディングを受け取って動く（[Drizzle <> Cloudflare D1](https://orm.drizzle.team/docs/connect-cloudflare-d1)）。表の定義から読み出した行に型が付き、型チェックが通ることを確かめた
- 読んだ時点で、npm の `latest` は `drizzle-orm` が0.45.4、`drizzle-kit` が0.31.11で、`rc` はどちらも1.0.0-rc.6だった。Drizzle のドキュメントは、`rc` をインストールする手順を案内している
- `latest` と `rc` のそれぞれで、同じ状態から別々の変更を2つ作り、出力を比べた。`latest` の `generate` は、どちらの変更にも `0001_` で始まる SQL を出し、`meta/_journal.json` と `meta/0001_snapshot.json` を、変更ごとに違う内容で出した。2つの PR が同時にマイグレーションを足すと、後からマージする PR は、マイグレーションを作り直す必要があると判断した
- `rc` の `generate` は、マイグレーションごとに時刻で始まる名前のフォルダーを作り、その中に `migration.sql` と `snapshot.json` を出した。2つの変更の出力を1つのディレクトリに合わせても、同じ名前のファイルはなかった。合わせた状態で `drizzle-kit check` が通り、`generate` は変更がないと答えた
- SQLite は、`INTEGER PRIMARY KEY` の列、`WITHOUT ROWID` の表、`STRICT` の表、`NOT NULL` を付けた列を除いて、主キーの列に NULL を保存できる（[CREATE TABLE](https://www.sqlite.org/lang_createtable.html)）。`id text PRIMARY KEY` で作った表に、`id` が NULL の行を保存できることを、テスト用の D1 で確かめた
- 列に `.primaryKey()` と `.notNull()` を付けた定義から `rc` の `generate` で作った SQL は `id text PRIMARY KEY` で、`NOT NULL` が付かなかった。主キーを表の定義の `primaryKey` で書き、列に `.notNull()` を付けると、SQL は `id text PRIMARY KEY NOT NULL` になった。この SQL で作った表では、`id` が NULL の行の保存が失敗した
- Wrangler は既定で、`migrations_dir` の直下の `.sql` だけを読む。フォルダーの中の SQL は、`migrations_pattern` を設定すると読む（[Migrations](https://developers.cloudflare.com/d1/reference/migrations/)）。`migrations_pattern` を `migrations/*/migration.sql` にして、`wrangler d1 migrations apply` が `rc` の出した SQL を時刻の順に適用することを、手元のデータベースで確かめた
- `drizzle-kit migrate` と `drizzle-kit push` を D1 に使うには、アカウント ID、データベース ID、API トークンを設定に渡す（[Drizzle <> Cloudflare D1](https://orm.drizzle.team/docs/connect-cloudflare-d1)）。`drizzle-kit` が適用を記録する表の既定の名前は `__drizzle_migrations` で（[Drizzle Kit configuration file](https://orm.drizzle.team/docs/drizzle-config-file)）、Wrangler が記録する `d1_migrations` とは別である。適用の流れは Wrangler で決めてある（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）ので、適用は Wrangler だけで行う
- `wrangler d1 migrations list` に、`previews` ブロックだけに書いたデータベースの名前を渡すと、そのデータベースが設定にないというエラーになった。Previews のドキュメントは、同じデータベースを最上位に書いた設定ファイルを別に作り、`--config` で渡す手順を示している（[D1 migrations](https://developers.cloudflare.com/workers/previews/resources/#d1-migrations)）。この形で、Preview 用のデータベースの未適用のマイグレーションを一覧できることを確かめた
- Workers の Vitest 連携は、マイグレーションを読む `readD1Migrations` と、適用する `applyD1Migrations` を用意している（[Test APIs](https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/)）。ストレージはテストのファイルごとに分かれる（[Isolation and concurrency](https://developers.cloudflare.com/workers/testing/vitest-integration/isolation-and-concurrency/)）。`readD1Migrations` に `migrationsPattern` を渡し、`setupFiles` に指定したファイルの中で `applyD1Migrations` を呼んで、テストから D1 に保存して読み出せることを確かめた
- `wrangler d1 migrations apply --local` で適用した表を、開発サーバーで動く Worker から読めることを確かめた。開発サーバーと Wrangler は、手元の同じデータベースを使う
- `worker/db/` は役割の名前である。`worker/` の中は役割の名前で分けている（[031](031-split-worker-and-put-shared-code-in-shared.md)）

## 検討したほかの案

### Drizzle の `latest` のバージョンを使う

正式にリリースされたバージョンである。`generate` の出力が Wrangler の既定の形と合うので、`migrations_pattern` の設定が要らない。2つの PR が同時にマイグレーションを足すと、ファイルの名前と `meta/` の中身が重なるので、採用しなかった。

### マイグレーションを `drizzle-kit migrate` で適用する

作成と適用のどちらも `drizzle-kit` で済む。適用の記録が Wrangler と別の表になることと、API トークンを `drizzle-kit` にも渡す必要があることから、採用しなかった。

### 主キーの列に CHECK 制約を足す

列の `.primaryKey()` を残し、表の定義に `id IS NOT NULL` の CHECK 制約を足す案である。`generate` で作った SQL に CHECK 制約が付くことは確かめた。`NOT NULL` で書けることを別の制約で書くことになるので、採用しなかった。
