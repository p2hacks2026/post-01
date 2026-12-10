# 取り出した言葉は D1 の2つの表に保存し、発表者用の接続にだけ配る

## 状態

有効

## 背景

[088-extract-reaction-words-with-workers-ai-when-exclamation-arrives.md](088-extract-reaction-words-with-workers-ai-when-exclamation-arrives.md) で、「！」が届いたときに Workers AI で言葉を取り出し、結果を保存して3つの画面で使うことにした。保存する場所と形、画面に届ける方法を決める必要があった。

前提は次のとおりである。

- 言葉は発表ごとに持つ。同じ反応の言葉は発表の中で1つにまとめる
- 1つの「！」から複数の言葉を取り出し、1つの言葉は複数の「！」に付く
- 言葉を取り出すのは「！」を配ったあとなので、言葉は「！」より遅れて決まる
- 「！」は D1 の `exclamations` に保存している（[067](067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)）
- 本番と Preview の D1 には、言葉の表がない間に届いた「！」がある

## 決めたこと

- D1 に `words` と `exclamation_words` の2つの表を足す
  - `words` は言葉1つが1行で、列は `id`、`presentation_id`、`text`、`created_at` にする。`(presentation_id, text)` に UNIQUE の索引を付ける
  - `exclamation_words` は「！」と言葉の対応1つが1行で、列は `exclamation_id`、`word_id`、`presentation_id` にする。主キーは `(exclamation_id, word_id)` にし、`presentation_id` に索引を付ける
- 外部キーは付けない。`exclamations` と同じく、表を作り直すマイグレーションで失敗するか行が消えるためである（[045](045-keep-scripts-as-json-column-and-exclamations-in-separate-table.md)）
- 言葉を保存したら、Durable Object から `exclamation_words_added` のメッセージを発表者用の接続にだけ配る
- 「！」の一覧を返すルートは、`exclamationWords` に、言葉を取り出し終えた「！」ごとの言葉を入れて返す
- 表を足すマイグレーションで、それまでに保存した文章付きの「！」は、前後の空白を除いた文章をそのまま1つの言葉にする。同じ発表の同じ文章は1つの言葉にまとめる

## 理由

- 言葉を別の表に持つと、まとめた言葉に ID が付き、言い換えの違うコメントを同じ ID で数えられる。`exclamations` に JSON の列で持つと、言葉の ID を発表の中でそろえる手段が別に要る
- `(presentation_id, text)` の UNIQUE の索引があると、同じ表記の言葉を同時に2つ足そうとしても1行になる。`INSERT ... ON CONFLICT DO NOTHING` のあとで表記から引き直す
- 主キーを `(exclamation_id, word_id)` にすると、1つのコメントに同じ言葉を2回付けても1行になる。画面でも同じ言葉は1件と数える
- ワードクラウドを発表中に出すのは発表者ツール画面だけである。発表画面に映る画面と聴取者のコメント画面は言葉を使わないので、配らない。振り返り画面と HTML 出力は終了したあとに一覧のルートで取る
- 発表者ツール画面はつないだあとに一覧を取る。一覧と WebSocket の両方に同じ「！」の言葉が入ることがあるので、画面は「！」の ID で重ねて1つにする
- 言葉の表がない間に届いた「！」は、Workers AI で取り出し直さない。#191 の md で、取り出せなかったコメントは文章をそのまま1つの言葉にすると決めているので、その扱いに合わせた。マイグレーションで足すので、取り出し直す処理を別に作らずに済む

## 検討したほかの案

### 言葉を `exclamations` の JSON の列に持つ

「！」1行に、取り出した言葉の表記を JSON で持つ案である。まとめた言葉の ID がないので、言い換えを同じ言葉として数えるには、まとめ先の表記をそのまま入れるしかない。まとめ先の表記が「！」ごとに書き写されるので、採用しなかった。

### 言葉の追加を「！」の追加と同じメッセージで配る

AI を待ってから `exclamation_added` を配る案である。#191 で「！」の配信は AI を待たないと決めたので、採用しなかった。
