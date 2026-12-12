# D1 の `exclamations` の位置の列に NULL を許し、2つの列を CHECK 制約で揃える

## 状態

有効

## 背景

D1 の `presentations` と `exclamations` の列は [105](105-keep-presentation-and-presenter-names-in-presentations.md) で決めていた。105 は、`exclamations` の列のうち `text` と `username` だけが NULL を許すとしていた。

仕様書の「[コメント画面の改善｜仕様](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=1370-6751)」の「送るもの」で、文章のある「！」（コメント）は、位置を付けても付けなくてもよくなった。文章のない「！」（リアクション）は、今までどおり位置が必ず付く。位置の列の決定が変わるので、105 を全体で置き換える。

決める必要があったのは次のことである。

- 位置のない「！」を、位置の2つの列でどう表すか
- 片方の列だけが NULL の行を、表で防ぐかどうか
- 「文章のない「！」は位置が必須」という決まりを、どこで確かめるか

前提は次のとおりである。

- 位置は `position_x` と `position_y` の2つの real の列で持っている
- SQLite では列の NOT NULL を外すのに表を作り直す。drizzle-kit は表を作り直すマイグレーションを出す
- 同じ仕様書の「今回は作らないもの」に、スライドの場所を指さないリアクションを「用意する方針だが、優先度は低い」とある

## 決めたこと

### `exclamations` の位置の列

- `position_x` と `position_y` は NULL を許す。位置のない「！」は、2つの列の両方を NULL にする
- 2つの列は CHECK 制約 `exclamations_position_pair` で揃える。制約の式は `(position_x IS NULL) = (position_y IS NULL)` である
- 「文章のない「！」は位置が必須」は、表の制約にしない。入力の検証（`newExclamationSchema`）で確かめる
- 型 `Exclamation` の `position` は `{ x, y } | null` にする。2つの列が NULL の行は、`position` が null の「！」として返す

### 105 から書き写した決定

#### 列

- `presentations` の `pdf_filename` を `presentation_name`（text）に改名する。NOT NULL のままにし、既定値は付けない。元の PDF のファイル名を別に持つ列は置かない
- `presentations` に `presenter_name`（text）を足す。NOT NULL にし、既定値を `''` にする
- `page_count`（integer）は NOT NULL にする。既定値は付けない
- `pdf_filename` か `page_count` が NULL の行は、2つの列を NOT NULL にしたマイグレーションで新しい表に引き継がない。そのマイグレーションの `INSERT ... SELECT` には、2つの列がどちらも NULL でない行だけを選ぶ条件を足してある
- 引き継がない行の参加リンクの文字列を残す処理は作らない
- `scripts`（text）は NOT NULL にし、既定値を `'{}'` にする
- 台本は `scripts` に、スライド番号をキーにした JSON で持つ。キーのないスライドは、台本が空として扱う
- 「！」は `exclamations` の表に、1件を1行で持つ
- `exclamations` の列は `id`、`presentation_id`、`slide_number`、`position_x`、`position_y`、`kind`、`text`、`username`、`sent_at` にする。NULL を許すのは `position_x`、`position_y`、`text`、`username` である
- 位置は `position_x` と `position_y` の2つの real の列で持つ
- 時刻は `created_at` と同じく、Unix 時刻のミリ秒を integer で持つ
- `exclamations` の `(presentation_id, sent_at)` に索引を付ける
- `exclamations` の `presentation_id` に外部キーの制約は付けない
- `kind` に CHECK 制約は付けない
- スライドの画像のキーと URL のための列は [081](081-put-slides-version-in-r2-keys-and-image-urls.md) のとおりにする。画像がそろったことを表す列は [082](082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)、PDF を入れ直している間の列は [083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md) のとおりにする

#### 発表名の初期値と、受け付ける値

- 発表を作るときは、クエリの `filename` から末尾の `.pdf` を外した値を `presentation_name` に入れる。大文字と小文字は区別しない。`.pdf` だけの名前からは外さない
- 発表名は1文字以上にする。発表者名は空の文字列も受け付ける
- 字数の上限は設けない。前後の空白は削らず、改行も断らない

#### 保存するルート

- 発表名と発表者名は `PUT /api/presenter/:presenterToken/names` で保存する。JSON の `{ "presentationName": 文字列, "presenterName": 文字列 }` を受け取る。2つとも必須で、成功したら204を返す
- 受け付けるのは準備中の発表だけにする。ルートは Durable Object の `getProgress` で状態を読んでから D1 に書く。準備中でないときは、409と `invalid_state` を返す
- 画像がそろう前の発表は受け付けない。発表を引く関数がそろう前の行を返さないので、404と `presentation_not_found` になる
- 発表を作るルートの入力は変えない。PDF を取り込む前に入力した値は、取り込みが終わったあとに画面がこのルートで保存する
- PDF を入れ直しても、発表名は変えない

#### 返し方

- 発表名と発表者名は、発表者用の応答（`PresenterPresentation`）と聴取者用の応答（`AudiencePresentation`）の `presentationName` と `presenterName` で返す。表示用の応答には入れない
- 聴取者用の応答には発表の状態によらず入れる
- 保存しても、WebSocket ではどの画面にも配らない。メッセージの型も `shared/messages.ts` に足さない

## 理由

### 位置の列に NULL を許す

- 仕様書の「送るもの」で、コメントの位置は「付けても付けなくてもよい」になった
- `drizzle-kit generate` が出したマイグレーションは、`__new_exclamations` を作って全行を写し、元の表を消して改名し、索引を作り直す形だった
- 位置の列を NOT NULL にしていたマイグレーションまでを当てた表に位置つきの行を入れ、残りのマイグレーションを当てた。行は同じ位置のまま残り、`exclamations_presentation_id_sent_at_idx` も残った。テストで確かめた
- `worker/db/schema.ts` の表には外部キーがないので、表を作り直しても、ほかの表の行は消えない

### 2つの列を CHECK 制約で揃える

- 片方の列だけが NULL の行は、位置として読めない。表で防いでおけば、行を読む側はこの行を考えずに済む
- `kind` に CHECK 制約を付けなかった理由は、種類の定義が変わるたびに表の定義を変えずに済ませるためである（[045](045-keep-scripts-as-json-column-and-exclamations-in-separate-table.md)）。2つの列を揃えるという決まりは、種類の定義のようには変わらない。この理由は当たらないと判断した
- drizzle-kit 1.0.0-rc.6 は、`sqliteTable` の3つ目の引数に書いた `check()` を、`CREATE TABLE` の `CONSTRAINT ... CHECK(...)` として出した
- 片方の列だけが NULL の行の挿入は `CHECK constraint failed: exclamations_position_pair` で失敗し、両方が NULL の行は挿入できた。テストで確かめた

### 「文章のない「！」は位置が必須」を表の制約にしない

- 仕様書はスライドの場所を指さないリアクションを用意する方針としている。そのときは、文章も位置もない「！」を保存することになる。表の制約にすると、そのたびに表を作り直すことになる
- 入力の検証で確かめれば、文章のない「！」に位置がないときは、ルートが400と `invalid_input` を返す。テストで確かめた

### 105 から書き写した決定

- 位置の列のほかは 105 の決定を変えていない。理由は [105](105-keep-presentation-and-presenter-names-in-presentations.md) の「理由」にある
- 105 の理由のうち、テストで確かめたものは、今回もそのテストが通ることを確かめた。マイグレーションと drizzle-kit の動き、古い Worker についての判断は、確かめ直していない

## 検討したほかの案

### NULL を許すだけで、CHECK 制約を付けない

表の定義が少し短くなる。片方の列だけが NULL の行を防ぐのは、入力の検証と保存する関数だけになる。行を読む側が片方だけ NULL の行を考えることになる。採用しなかった。

### 文章のない「！」は位置が必須、も CHECK 制約にする

表だけで、文章も位置もない行を防げる。スライドの場所を指さないリアクションを用意するときに、表を作り直すことになる。採用しなかった。

### 105 で検討した案

元のファイル名の列を残す案、`presenter_name` に NULL を許す案、保存するルートと返し方のほかの案は、[105](105-keep-presentation-and-presenter-names-in-presentations.md) の「検討したほかの案」にある。
