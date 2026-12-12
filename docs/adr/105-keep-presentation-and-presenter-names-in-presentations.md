# D1 の `presentations` に発表名と発表者名を持ち、発表名は PDF のファイル名から作って準備中だけ書き換えられるようにする

## 状態

置き換え済み（[135-allow-positionless-exclamations-with-paired-position-columns.md](135-allow-positionless-exclamations-with-paired-position-columns.md) を参照）

## 背景

発表名と発表者名の持ち方は [084](084-keep-presentation-and-presenter-names-in-presentations.md) で決めていた。084 は発表名と発表者名を表示用と聴取者用の応答には入れないとしていた。仕様書の「[振り返り画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-2)」に、終了した発表の参加リンクで開く聴取者用の表示が加わった。この表示も発表名と発表者名を出す。084 のこの1行が変わるので、084 を全体で置き換える。

084 は [072](072-keep-presentation-and-presenter-names-in-presentations.md) を全体で置き換えた ADR である。072 はスライドの画像のキーと URL のための列を足さないとしていた。PDF の入れ直しのために、画像のキーと URL にバージョンを入れ、バージョンの列を足すことにしたので、084 で置き換えた（[081](081-put-slides-version-in-r2-keys-and-image-urls.md)）。

072 を書いたときの背景は次のとおりである。

D1 には準備で決まる値と「！」を保存する（[067](067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)）。`presentations` の列と「！」の表は [056](056-require-pdf-filename-and-page-count-in-presentations.md) で決めていた。056 は元の PDF のファイル名を `pdf_filename` の列に持ち、発表者用の応答で返すとしていた。

仕様書の「[発表準備画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=114-2)」では、発表者が発表名と発表者名を設定する。設定した値は振り返り画面と HTML 出力に出る。発表名と元の PDF のファイル名は、同じものとして扱うことにした。

決める必要があったのは次のことである。

- 発表名と発表者名を置く列と、その形
- 発表名の初期値と、入力として受け付ける値
- 保存するルートの形と、受け付ける発表の状態
- 保存した値を返す応答と、WebSocket で配るかどうか
- 画像がそろう前の発表と、PDF を入れ直したときの扱い

前提は次のとおりである。

- 元のファイル名とページ数は、発表を作るリクエストのクエリで届く（[043](043-receive-pdf-as-request-body-and-metadata-in-query.md)）
- 画像がそろう前の発表は、画像を保存するルートと完了のルートからだけ引ける（[082](082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)）
- 発表準備画面は、自分では WebSocket につながない（[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md)）
- 仕様書の「状態と遷移」では、発表者用 URL を開くと、準備中は発表準備画面を、終了のあとは振り返り画面を出す
- 発表準備画面の仕様書では変えられる発表の状態、字数の上限、PDF を取り込む前に入力した値の扱いが未決である。それぞれに「決まるまでの実装」が書いてある
- 台本はスライドごとに持つ、書式のない文章で、改行を含む
- 「！」1件の中身は `shared/exclamation.ts` の `Exclamation` の型のとおりである。「！」は発表中に増え続け、発表ごとに送信時刻の古い順で一覧にする

## 決めたこと

### 列

- `presentations` の `pdf_filename` を `presentation_name`（text）に改名する。NOT NULL のままにし、既定値は付けない。元の PDF のファイル名を別に持つ列は置かない
- `presentations` に `presenter_name`（text）を足す。NOT NULL にし、既定値を `''` にする
- `page_count`（integer）は NOT NULL にする。既定値は付けない
- `pdf_filename` か `page_count` が NULL の行は、2つの列を NOT NULL にしたマイグレーションで新しい表に引き継がない。そのマイグレーションの `INSERT ... SELECT` には、2つの列がどちらも NULL でない行だけを選ぶ条件を足してある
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
- スライドの画像のキーと URL のための列は [081](081-put-slides-version-in-r2-keys-and-image-urls.md) のとおりにする。画像がそろったことを表す列は [082](082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)、PDF を入れ直している間の列は [083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md) のとおりにする

### 発表名の初期値と、受け付ける値

- 発表を作るときは、クエリの `filename` から末尾の `.pdf` を外した値を `presentation_name` に入れる。大文字と小文字は区別しない。`.pdf` だけの名前からは外さない
- 発表名は1文字以上にする。発表者名は空の文字列も受け付ける
- 字数の上限は設けない。前後の空白は削らず、改行も断らない

### 保存するルート

- 発表名と発表者名は `PUT /api/presenter/:presenterToken/names` で保存する。JSON の `{ "presentationName": 文字列, "presenterName": 文字列 }` を受け取る。2つとも必須で、成功したら204を返す
- 受け付けるのは準備中の発表だけにする。ルートは Durable Object の `getProgress` で状態を読んでから D1 に書く。準備中でないときは、409と `invalid_state` を返す
- 画像がそろう前の発表は受け付けない。発表を引く関数がそろう前の行を返さないので、404と `presentation_not_found` になる
- 発表を作るルートの入力は変えない。PDF を取り込む前に入力した値は、取り込みが終わったあとに画面がこのルートで保存する
- PDF を入れ直しても、発表名は変えない

### 返し方

- 発表名と発表者名は、発表者用の応答（`PresenterPresentation`）と聴取者用の応答（`AudiencePresentation`）の `presentationName` と `presenterName` で返す。表示用の応答には入れない
- 聴取者用の応答には発表の状態によらず入れる
- 保存しても、WebSocket ではどの画面にも配らない。メッセージの型も `shared/messages.ts` に足さない

## 理由

### 発表名を `pdf_filename` の列で持つ

- 発表名と元のファイル名は同じものとして扱う。列を分けると、同じものを2つの列に持つことになる
- 056 が `pdf_filename` の列を消さなかったのは、元のファイル名を発表を作ったあとの画面で使うためだった。画面はこの値を、発表名として引き続き使う
- 非対話で `drizzle-kit generate` を実行すると、列の改名か新しい列かを `--hints` で指定するよう求め、マイグレーションを作らずに終わった。改名の hint を渡すと、出た SQL は `ALTER TABLE ... RENAME COLUMN` と `ALTER TABLE ... ADD` の2文だった。`presentations` を作り直す文はなかった
- 改名より前のマイグレーションまでを適用した表に `pdf_filename` が `slides.pdf` の行を入れた。そのあと残りのマイグレーションを適用すると、その行の `presentation_name` は `slides.pdf` になり、`presenter_name` は空の文字列になった。テストで確かめた
- 発表名を入れずに行を挿入すると、`NOT NULL constraint failed: presentations.presentation_name` で失敗した。テストで確かめた

### マイグレーションを適用したあとの古い Worker

- 本番では、マイグレーションを適用してから新しい Worker が動くまでの間、前の Worker が `pdf_filename` の列を読み書きする（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）。この間は、発表を作るルートと発表者用の発表を引くルートが失敗すると判断した。試してはいない
- Preview 用のデータベースは共有している（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）。この変更を取り込んでいない PR の Preview では、マイグレーションを適用したあと、同じ2つのルートが失敗すると判断した。試してはいない

### 初期値で `.pdf` を外す

- 発表名は振り返り画面と HTML 出力に出る。拡張子を付けたまま出さないために外す
- `.pdf` だけの名前から外すと、発表名が空になる。空の発表名は受け付けないので、外さずに残す
- `SLIDES.PDF` は `SLIDES` になり、`slides.pdf.bak` と `.pdf` はそのまま残った。テストで確かめた

### 発表者名を空の文字列で持つ

- 発表準備画面の仕様書の「決まるまでの実装」では、入力していないときは何も出さない。空の文字列と null を分けて扱う場面がない
- 一度も保存していない発表を引くと、`presenterName` が空の文字列で返った。テストで確かめた

### 準備中だけ受け付ける

- 発表準備画面の仕様書の「決まるまでの実装」は、準備中だけ変えられる、である
- 状態の確かめ方は台本を保存するルートと同じである。発表中と終了のあとの発表には409が返り、値は変わらなかった。テストで確かめた

### 字数の上限と、空白や改行の扱い

- 発表準備画面の仕様書の「決まるまでの実装」は、上限を設けない、である
- 空白と改行の扱いは仕様書に書かれていないので、決まりを足さなかった

### 画像がそろう前の発表は受け付けない

- 仕様書によると、画面は PDF を取り込み終えると発表者用 URL へ移る。PDF を取り込む前に入力した値は、そのときに保存すれば足りる
- 画像がそろう前の発表も引ける関数は、画像を保存するルートと完了のルートのために置いてある（[082](082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)）。使うルートを増やさない
- 画像がそろう前の発表に保存すると、404が返った。テストで確かめた

### 発表を作るルートの入力を変えない

- 発表準備画面の仕様書の「決まるまでの実装」は、画面で持っておき、発表を作ったあとに保存する、である
- 発表を作るリクエストのクエリ（[043](043-receive-pdf-as-request-body-and-metadata-in-query.md)）を変えずに済む

### PDF を入れ直しても発表名を変えない

- 入れ直すたびにファイル名で上書きすると、発表者が書き換えた発表名が消える
- 入れ直すときのクエリの `filename` を別の名前にしても、入れ直したあとの発表名は変わらなかった。テストで確かめた

### 発表者用と聴取者用の応答に入れる

- 仕様書で発表名と発表者名を出すのは、発表準備画面、振り返り画面、HTML 出力である。振り返り画面には発表者用 URL で開く発表者用の表示と、終了した発表の参加リンクで開く聴取者用の表示がある
- 振り返り画面の部品は発表名と発表者名を `presentationName` と `presenterName` の props で受け取る。聴取者用の応答のキーの名前を、発表者用の応答と同じにした
- 参加リンクを開くと、状態で画面を切り替える部分が、聴取者用の発表を引く API を呼ぶ（[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md)）。この応答に入れたので、ルートは増えていない
- 準備中と発表中の参加リンクの画面は、いまは発表名と発表者名を使わない。終了のときだけ入れる案は、「検討したほかの案」のとおり採用しなかった
- 保存したあと、参加リンクで引いた応答に2つの値が入り、表示用で引いた応答に2つのキーがなかった。テストで確かめた
- 台本を保存した発表を参加リンクで引いても、応答に台本が入らなかった。テストで確かめた
- `AppType` から作ったクライアントで、聴取者用の応答の `presentationName` と `presenterName` が `string` と推論されることを、型チェックで確かめた

### WebSocket で配らない

- 台本と同じ理由である（[064](064-do-not-deliver-scripts-over-websocket.md)）。発表準備画面は自分では WebSocket につながないので、配っても受け取って出す画面がない
- 配らないと、発表者用 URL をほかの画面でも開いているとき、その画面は古い発表名を出したままになる。台本と同じく、まれな場面だと判断した

### 画像のキーと URL の列

- バージョンの列を足す理由は [081](081-put-slides-version-in-r2-keys-and-image-urls.md) に、入れ直している間の列を足す理由は [083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md) にある

### 084 から書き写した決定

- 返し方の1行のほかは 084 の決定を変えていない
- 理由のうち、テストで確かめたものは、今回もそのテストが通ることを確かめた。マイグレーションと drizzle-kit の動き、古い Worker についての判断は、072 を書いたときのもので、今回は確かめ直していない

### 056 から書き写した決定

- `page_count` を NOT NULL にすること、NULL の行を引き継がないこと、台本を JSON の列で持つこと、「！」を別の表に置くこと、外部キーと CHECK 制約を付けないことの理由は、[056](056-require-pdf-filename-and-page-count-in-presentations.md) と [045](045-keep-scripts-as-json-column-and-exclamations-in-separate-table.md) の「理由」にある。今回は確かめ直していない

## 検討したほかの案

### 元のファイル名の列を残し、発表名の列を別に足す

元のファイル名が残り、HTML 出力のファイル名などに使える。発表名と同じものとして扱う値を、2つの列に持つことになる。採用しなかった。

### `presenter_name` に NULL を許す

入力していないことを null で表せる。空の文字列と null を分けて扱う場面がない。採用しなかった。

### 画像がそろう前の発表にも保存を受け付ける

画面は取り込みの途中でも発表名を保存できる。画像がそろう前の発表を引くルートが増える。取り込みが終わってから保存すれば足りるので、採用しなかった。

### 発表を作るルートのクエリで、発表者名も受け取る

PDF を取り込む前に入力した値を、1回のリクエストで保存できる。発表を作るルートの入力が増える。仕様書の「決まるまでの実装」は発表を作ったあとに保存するとしているので、採用しなかった。

### 発表名と発表者名を、項目ごとに別のルートで保存する

片方だけを送れる。発表準備画面は「設定」を押したときに2つをまとめて保存する。採用しなかった。

### 保存した値を `presenter` の接続に配る

ほかの画面にも新しい発表名がすぐに出る。メッセージの型と、受け取る処理が増える。台本を配らない理由（[064](064-do-not-deliver-scripts-over-websocket.md)）と同じく、採用しなかった。

### 表示用の応答にも入れる

発表画面に映る画面にも発表名を出せる。仕様書には、この画面に出す記述がない。採用しなかった。

### 聴取者用の応答には、終了した発表のときだけ入れる

準備中と発表中の応答が変わらない。応答の型を状態で分けることになり、参加リンクの画面は状態で型を絞り込んでから値を読むことになる。採用しなかった。

### 終了した発表の振り返り用のルートを足す

`GET /api/join/:joinCode/review` のようなルートで、発表と「！」の一覧をまとめて返す案である。発表を引く応答は変わらない。「！」の一覧と同じ中身を2つのルートで返すことになり、発表者用にはない形のルートが増える。採用しなかった。

### 056 で検討した案

NULL の行の扱い、台本を別の表に置く案、`exclamations` に外部キーを付ける案は、[056](056-require-pdf-filename-and-page-count-in-presentations.md) の「検討したほかの案」にある。
