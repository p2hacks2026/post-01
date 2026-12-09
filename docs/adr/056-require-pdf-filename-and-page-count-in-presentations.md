# D1 の `presentations` のファイル名とページ数を NOT NULL にし、台本は JSON の列で、「！」は別の表で持つ

## 状態

置き換え済み（[072-keep-presentation-and-presenter-names-in-presentations.md](072-keep-presentation-and-presenter-names-in-presentations.md) を参照）

## 背景

D1 には準備で決まる値と「！」を保存する（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）。置く表と列は [045](045-keep-scripts-as-json-column-and-exclamations-in-separate-table.md) で決めていた。045 は `pdf_filename` と `page_count` に NULL を許していた。そのときの発表を作る関数（`createPresentation`）が、ID、参加リンクの文字列、発表者用の文字列のハッシュ、作った時刻の4つの列だけで行を作っていたためである。

その後、発表を作る関数は元のファイル名とページ数を必ず受け取るようになった（[054](054-store-pdf-in-r2-before-creating-row-in-d1.md)）。NULL を許したままにすると、ページ数を読むルートのそれぞれが、NULL のときの扱いを書くことになる。045 の NULL を許す決定を外して、残りを決め直す必要があった。

前提は次のとおりである。

- 本番用のデータベースの `presentations` には、すでに行がある（[045](045-keep-scripts-as-json-column-and-exclamations-in-separate-table.md)）。4つの列だけで作った行なので、`pdf_filename` と `page_count` は NULL であると判断した。データベースの中身は見ていない
- 4つの列だけで作った発表には、元の PDF がない。PDF を R2 に保存する処理ができたのは、発表を作る関数が元のファイル名とページ数を受け取るようになったのと同じ変更である（[054](054-store-pdf-in-r2-before-creating-row-in-d1.md)）
- 本番用のデータベースへのマイグレーションは、Worker をデプロイする前に適用する。Preview 用のデータベースはすべての PR の Preview で共有し、`main` に push されたときにマイグレーションを適用する（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）
- 一度発行した参加リンクの文字列は、ほかの発表に割り当てない。発表の行を消すと、その文字列は UNIQUE 制約の対象から外れる（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）
- 台本はスライドごとに持つ、書式のない文章で、改行を含む
- 「！」1件の中身は `shared/exclamation.ts` の `Exclamation` の型のとおりである。「！」は発表中に増え続け、発表ごとに送信時刻の古い順で一覧にする
- 元のファイル名とページ数は、発表を作るリクエストのクエリで届く（[043](043-receive-pdf-as-request-body-and-metadata-in-query.md)）

## 決めたこと

- `presentations` の `pdf_filename`（text）と `page_count`（integer）は NOT NULL にする。既定値は付けない
- `pdf_filename` か `page_count` が NULL の行は、NOT NULL にするマイグレーションで新しい表に引き継がない
- そのために、`drizzle-kit generate` が出した SQL のうち、行を新しい表に写す `INSERT ... SELECT` に、2つの列がどちらも NULL でない行だけを選ぶ条件を足す
- 引き継がない行の参加リンクの文字列を残す処理は作らない
- `scripts`（text）は NOT NULL にし、既定値を `'{}'` にする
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

### ファイル名とページ数を NOT NULL にする

- 発表を作る関数は元のファイル名とページ数を必ず受け取る（[054](054-store-pdf-in-r2-before-creating-row-in-d1.md)）。新しく作る行には、2つの値が入る
- 表の定義を NOT NULL にすると、Drizzle が推論する行の型で、`pdfFilename` が `string` に、`pageCount` が `number` になった。2つの値を入れない挿入は型エラーになった。確かめるためのファイルを一時的に置いて、型チェックをした。このファイルは残していない
- 2つの値を入れない挿入は、`NOT NULL constraint failed: presentations.pdf_filename` で失敗した。テストで確かめた

### NULL の行を引き継がない

- `drizzle-kit generate` が出した SQL は新しい表を作り、行を写し、元の表を消し、新しい表の名前を変えるものだった
- 条件を足す前の SQL を、2つの列が NULL の行がある表に適用すると、`NOT NULL constraint failed` で失敗した。SQL から条件を一時的に外して、下のテストを実行して確かめた
- 条件を足した SQL を適用すると、2つの列が NULL の行は残らなかった。値のある行は台本と一緒に残り、`exclamations` の行も残った。テストで確かめた
- 2つの列が NULL の行は、元の PDF がない発表である。ページ数を埋める方法がない
- 引き継がない行の参加リンクの文字列は、UNIQUE 制約の対象から外れ、ほかの発表に割り当てられうる（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）
- 「！」を保存するルートはまだ実装していない。引き継がない発表を指す「！」の行はないと判断した。データベースの中身は見ていない

### マイグレーションを適用したあとの古い Worker

- 本番では、マイグレーションを適用してから新しい Worker が動くまでの間、前の Worker が4つの列だけで行を作る（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）。この間は、発表を作るルートが失敗すると判断した。試してはいない
- Preview 用のデータベースは共有している（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）。この変更を取り込んでいない PR の Preview では、マイグレーションを適用したあと、発表を作るルートが失敗すると判断した。試してはいない

### 台本を JSON の列で持つ

- スライド1枚の台本は `json_set` を使った1文の `UPDATE` で書けた。ほかのスライドの台本は残り、改行も残った。テストで確かめた
- 1つの D1 のデータベースはクエリを1つずつ処理する（[Limits](https://developers.cloudflare.com/d1/platform/limits/)）。2つの画面が別々のスライドの台本を同時に保存しても、`UPDATE` が1つずつ順に実行されるので、片方が消えることはないと判断した。同時の保存は試していない
- 発表を引くときに、ページ数と台本を `presentations` の1行から読める
- D1 の1行の上限は2MBである（[Limits](https://developers.cloudflare.com/d1/platform/limits/)）。台本の長さの上限は決めていない。1つの発表の台本の合計が2MBを超えると、保存が失敗すると判断した。試してはいない

### 「！」を別の表に置く

- 「！」は発表中に増え続ける。`presentations` の行に入れると、1行の上限の2MBに近づく
- 「！」を保存し、発表の ID で絞って送信時刻の順に読めることを、テストで確かめた

### 外部キーを付けない

- 外部キーについて確かめたことは、[045](045-keep-scripts-as-json-column-and-exclamations-in-separate-table.md) の「理由」にある。今回は確かめ直していない
- 外部キーを付けると `presentations` を作り直すマイグレーションが失敗するか、「！」の行が消えると、045 で判断していた
- 今回のマイグレーションは `presentations` を作り直す。外部キーを付けていない `exclamations` の行が作り直したあとも残ることを、テストで確かめた
- 「！」を保存するルートは、URL の文字列で発表を引いてから保存する。発表を削除する処理はない

### CHECK 制約を付けない

- 種類の定義は `shared/exclamation-kinds.ts` にあり、今は仮の3種類である。種類を変えるたびに表の定義を変えずに済むよう、受け付ける種類はルートで確かめる

## 検討したほかの案

### NULL を許したまま、発表を引く関数が NULL の行を見つからないものとして扱う

マイグレーションが要らず、古い Worker が4つの列だけで行を作っても挿入は成功する。NULL を扱う場所は発表を引く関数だけで済む。表の定義からは、値が必ずあることが分からない。Drizzle が推論する型も NULL を含んだままになる。採用しなかった。

### 2つの列に既定値を付ける

古い Worker が4つの列だけで行を作っても挿入は成功する。元のファイル名とページ数を入れない行を、また作れるようになる。採用しなかった。

### NULL の行に仮のページ数を入れて引き継ぐ

行と参加リンクの文字列が残る。元の PDF がないので、正しいページ数は分からない。採用しなかった。

### `pdf_filename` の列を消す

元のファイル名をクエリで受け取らずに済む。元のファイル名は発表を作ったあとの画面で使うので、採用しなかった。

### 台本を別の表に置く

発表の ID とスライド番号を主キーにして、スライド1枚の台本を1行で持つ案である。Drizzle の `insert` と `onConflictDoUpdate` で書ける。表が1つ増え、発表を引くときの問い合わせが1つ増える。採用しなかった。

### `exclamations` に外部キーを付ける

存在しない発表の ID を持つ「！」の保存を、D1 が拒むようになる。`presentations` を作り直すマイグレーションが失敗するか、「！」の行が消えると 045 で判断していたので、採用しなかった。

### スライドの画像がそろったことを表す列を、今足す

画像の保存を実装する PR が列を足さずに済む。画像がそろう前の発表をどう扱うかを決めていないので、列の要否も決めなかった。
