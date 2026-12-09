# D1 の `presentations` にファイル名、ページ数、台本の列を足し、「！」は別の表に置く

## 状態

置き換え済み（[056-require-pdf-filename-and-page-count-in-presentations.md](056-require-pdf-filename-and-page-count-in-presentations.md) を参照）

## 背景

D1 には準備で決まる値と「！」を保存する（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）。`presentations` の列は ID、参加リンクの文字列、発表者用の文字列のハッシュ、作った時刻の4つだけだった。元の PDF のファイル名、スライドの枚数、台本、「！」の4つについて、置く表と列を決める必要があった。

前提は次のとおりである。

- 本番用のデータベースの `presentations` には、すでに行がある
- 本番用のデータベースへのマイグレーションは、Worker をデプロイする前に適用する（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）。適用してから新しい Worker が動くまでは、前の Worker が今の4つの列だけで行を作る
- 表の定義を変える PR は同じ時期に複数出る（[038](038-use-drizzle-for-d1-and-apply-migrations-with-wrangler.md)）。API のルートを実装する PR ごとに表や列を足すことがないように、1つの PR でまとめて足す
- 台本はスライドごとに持つ、書式のない文章で、改行を含む
- 「！」1件の中身は `shared/exclamation.ts` の `Exclamation` の型のとおりである。「！」は発表中に増え続け、発表ごとに送信時刻の古い順で一覧にする
- 元のファイル名とページ数は、発表を作るリクエストのクエリで届く（[043](043-receive-pdf-as-request-body-and-metadata-in-query.md)）

## 決めたこと

- `presentations` に `pdf_filename`（text）、`page_count`（integer）、`scripts`（text）の3つの列を足す
- `pdf_filename` と `page_count` は NULL を許す。`scripts` は NOT NULL にし、既定値を `'{}'` にする
- 台本は `scripts` に、スライド番号をキーにした JSON で持つ。キーのないスライドは、台本が空として扱う
- 「！」は `exclamations` の表に、1件を1行で持つ
- `exclamations` の列は `id`、`presentation_id`、`slide_number`、`position_x`、`position_y`、`kind`、`text`、`username`、`sent_at` にする。`text` と `username` だけが NULL を許す
- 位置は `position_x` と `position_y` の2つの real の列で持つ
- 時刻は `created_at` と同じく、Unix 時刻のミリ秒を integer で持つ
- `exclamations` の `(presentation_id, sent_at)` に索引を付ける
- `exclamations` の `presentation_id` に外部キーの制約は付けない
- `kind` に CHECK 制約は付けない
- スライドの画像のキーと URL のための列は足さない（[046](046-build-r2-keys-from-presentation-id-and-join-code.md)）
- スライドの画像がそろったことを表す列を足すかどうかは、この ADR では決めない

## 理由

### 足す列

- `drizzle-kit generate` が出した SQL は `CREATE TABLE`、3つの `ALTER TABLE ... ADD`、`CREATE INDEX` だった。`presentations` を作り直す文はなかった
- 列を足すマイグレーションより前のマイグレーションだけを適用し、`presentations` に行を入れた。そのあとで残りのマイグレーションを適用した。入れてあった行は、`scripts` が `{}` に、`pdf_filename` と `page_count` が NULL になった。テストで確かめた
- 発表を作る関数（`createPresentation`）は、今の4つの列だけで行を作る。この関数で作った行も、`scripts` が `{}` に、`pdf_filename` と `page_count` が NULL になった。テストで確かめた

### 台本を JSON の列で持つ

- スライド1枚の台本は `json_set` を使った1文の `UPDATE` で書けた。ほかのスライドの台本は残り、改行も残った。テストで確かめた
- 1つの D1 のデータベースはクエリを1つずつ処理する（[Limits](https://developers.cloudflare.com/d1/platform/limits/)）。2つの画面が別々のスライドの台本を同時に保存しても、`UPDATE` が1つずつ順に実行されるので、片方が消えることはないと判断した。同時の保存は試していない
- 発表を引くときに、ページ数と台本を `presentations` の1行から読める
- D1 の1行の上限は2MBである（[Limits](https://developers.cloudflare.com/d1/platform/limits/)）。台本の長さの上限は決めていない。1つの発表の台本の合計が2MBを超えると、保存が失敗すると判断した。試してはいない

### 「！」を別の表に置く

- 「！」は発表中に増え続ける。`presentations` の行に入れると、1行の上限の2MBに近づく
- 「！」を保存し、発表の ID で絞って送信時刻の順に読めることを、テストで確かめた

### 外部キーを付けない

- D1 は既定で外部キーの制約を確かめる（[Foreign keys](https://developers.cloudflare.com/d1/sql-api/foreign-keys/)）。`PRAGMA foreign_keys = OFF` は、このページではクエリから変えられないと書かれ、SQL の文のページでは使えると書かれている（[SQL statements](https://developers.cloudflare.com/d1/sql-api/sql-statements/)）
- `drizzle-kit generate` は、表を作り直すときに `PRAGMA foreign_keys=OFF` で始まる SQL を出す。参加リンクの文字列の列を足したマイグレーションがこの形である
- 手元の workerd の D1 に、親の表と、親を外部キーで参照する子の表を作り、行を入れた。親の表を同じ形の SQL で作り直すと、`FOREIGN KEY constraint failed` で失敗した。`PRAGMA foreign_keys=OFF` を `PRAGMA defer_foreign_keys=true` に替えると、内部エラーで失敗した
- 同じことを、外部キーに `ON DELETE CASCADE` を付けて試した。作り直しは成功し、子の表の行はすべて消えた
- 外部キーを付けると、`presentations` を作り直すマイグレーションが失敗するか、「！」の行が消えると判断した
- 「！」を保存するルートは、URL の文字列で発表を引いてから保存する。発表を削除する処理はない

### CHECK 制約を付けない

- 種類の定義は `shared/exclamation-kinds.ts` にあり、今は仮の3種類である。種類を変えるたびに表の定義を変えずに済むよう、受け付ける種類はルートで確かめる

## 検討したほかの案

### 台本を別の表に置く

発表の ID とスライド番号を主キーにして、スライド1枚の台本を1行で持つ案である。Drizzle の `insert` と `onConflictDoUpdate` で書ける。表が1つ増え、発表を引くときの問い合わせが1つ増える。採用しなかった。

### `exclamations` に外部キーを付ける

存在しない発表の ID を持つ「！」の保存を、D1 が拒むようになる。`presentations` を作り直すマイグレーションが失敗するか、「！」の行が消えるので、採用しなかった。

### スライドの画像がそろったことを表す列を、今足す

画像の保存を実装する PR が列を足さずに済む。画像がそろう前の発表をどう扱うかを決めていないので、列の要否も決めなかった。
