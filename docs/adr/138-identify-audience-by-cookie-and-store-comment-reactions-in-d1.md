# 聴取者はサーバーが cookie で発行する乱数で見分け、コメントへのリアクションは D1 に1人1行で保存して、変わったときに件数を配る

## 状態

置き換え済み（[149-require-audience-cookie-to-send-and-issue-it-when-getting-presentation.md](149-require-audience-cookie-to-send-and-issue-it-when-getting-presentation.md) を参照）

## 背景

仕様書の「[コメント画面の改善｜仕様](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=1370-6751)」で、聴取者がコメント（文章のある「！」）に6種類のリアクションを付けられるようになった。「送るもの」と「コメントへのリアクション」には、次のことが書いてある。

- 1つのコメントの1つの種類につき、1人1回まで付けられる。自分が付けた種類をもう一度押すと外れる
- 自分が付けた種類は枠で囲む
- 押したら、サーバーの返事を待たずに件数と枠をすぐ変える。サーバーが受け付けなかったときは元に戻す
- 付けたり外したりできるのは発表中だけで、発表が終わるとどちらもできなくなる
- 発表者ツール画面では、コメントの文章の下に種類ごとの件数を出す

次のことを決める必要があった。

- 同じ人を見分ける方法。ログインはなく、サーバーにも画面にも聴取者を見分ける値がなかった
- 付ける操作と外す操作のルートの形
- 保存する場所と形
- 配るメッセージの中身と、配る先の接続の種類

前提は次のとおりである。

- 画面と API は同じ Worker から出る。画面は API を Hono RPC で呼ぶ
- 「！」は D1 の `exclamations` に置く（[067](067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)）。発表の状態は Durable Object にある
- 操作は HTTP で送り、配信は WebSocket でする（[021](021-send-operations-over-http-and-deliver-over-websocket.md)）。配信は Durable Object の `broadcast` で、送り先を接続の種類で選べる（[049](049-pass-connection-kind-in-header-and-keep-it-in-websocket-tags.md)）

## 決めたこと

### 本人の見分け方

- 聴取者を見分ける値（本人の ID）は、サーバーが発行して cookie で持たせる。画面は ID を作らず、読まず、送らない
- ID は `randomToken()` と同じ16バイトの乱数を base64url にした22文字にする
- cookie の名前は `audience_id` にし、`HttpOnly`、`Secure`、`SameSite=Lax`、`Path=/api/join` を付ける。期限は上限の400日にする
- 本人の ID を使うルート（聴取者用の「！」の一覧、付ける、外す）は、cookie がないか、22文字の base64url でないときに、新しい ID を発行して `Set-Cookie` で返す
- ID はブラウザーごとに1つで、発表をまたいで同じ値を使う
- WebSocket では本人の ID を使わない

### ルート

- 付ける操作は `PUT /api/join/:joinCode/exclamations/:exclamationId/reactions/:kind`、外す操作は同じパスの `DELETE` にする。本文はなく、成功したら204を返す
- 種類はパスで受け取り、`shared/exclamation-kinds.ts` の種類の ID で確かめる
- 付いている種類への `PUT` と、付いていない種類への `DELETE` も204を返す
- 受け付けるのは発表中の発表だけにする。ルートは Durable Object の `getProgress` で状態を読んでから D1 を読み書きする
- 断るときのステータスとコードは [140](140-return-api-errors-as-status-and-error-code-including-comment-not-found.md) で決める
- 「自分が付けた種類」の枠は、本人の画面が押したときに付け外しし、`PUT` と `DELETE` が2xx 以外を返したら元に戻す

### 保存

- D1 に `exclamation_reactions` の表を足す。リアクション1つが1行で、列は `exclamation_id`、`kind`、`audience_id`、`presentation_id` にする
- 主キーは `(exclamation_id, kind, audience_id)` にし、`presentation_id` に索引を付ける
- 外部キーと、`kind` の CHECK 制約は付けない
- 件数は D1 に持たず、要るたびに行を数える

### 配信

- 行が増えたか減ったときだけ、`exclamation_reactions_changed` のメッセージを配る。何も変わらなかったときは配らない
- メッセージには、「！」の ID と、そのコメントの全種類の件数（`counts`）を入れる。0件の種類はキーを入れない。本人が付けたかどうかは入れない
- 配る先は `presenter` と `join` の接続にする。`screen` の接続には配らない
- 一覧の中身は [139](139-return-all-exclamations-with-reaction-counts-and-my-reactions-only-to-audience.md) で決める

## 理由

### 本人の見分け方

- 本人の ID を作るのも確かめるのもサーバーなので、画面の側で ID を作る、保存する、呼び出しに付けるという3つの処理が要らない。画面が一覧を取るときに ID を付け忘れると、「自分が付けた種類」が黙って空になる。cookie はブラウザーが同じオリジンへのリクエストに自動で付けるので、この失敗が起きない
- `HttpOnly` にすると、ページの JavaScript から ID を読めない
- ほかの人の ID を名乗るには、その人のブラウザーにある乱数を知る必要がある。画面が作って localStorage に置く案でも同じで、この点は2つの案で差がない
- 1人が別のブラウザーやシークレットウィンドウで何度も付けることは、どちらの案でも防げない。ログインがないので、防ぐ手段を足していない
- 本人の ID は発表の ID と組で保存するので、発表をまたいで同じ値を使っても混ざらない
- 配るメッセージに本人ごとの値を入れないので、WebSocket の接続ごとに本人を知る必要がない
- cookie がないときと形が違うときに22文字の ID を発行し、`HttpOnly` と `Path=/api/join` が付き、その ID で保存されることを、テストで確かめた。ID の cookie があるときは発行し直さないことも、テストで確かめた
- `Secure` を付けた cookie を、手元の開発環境（http の localhost）のブラウザーが受け付けるかは確かめていない

### ルート

- 種類ごとの `PUT` と `DELETE` は、同じリクエストを何回送っても結果が変わらない。押すたびに付け外しが入れ替わる1本のルートにすると、再送や連打で状態が逆になることがある
- 同じ本人が同じ種類を2回付けても204で1件のままになり、2回目は配らないことを、テストで確かめた。付けていない種類を外しても204を返し、ほかの人のリアクションを消さないことも、テストで確かめた
- 仕様書は付けたり外したりできるのを発表中だけとしている。準備中の発表と終了した発表への `PUT` と `DELETE` が409と `invalid_state` になり、行が変わらないことを、テストで確かめた
- 仕様書は押したらサーバーの返事を待たずに件数と枠を変え、受け付けられなかったときは元に戻すとしている。「自分が付けた種類」は本人の画面にしかない値で、配信では届かないので、画面は元に戻すかどうかを `PUT` と `DELETE` の応答で決める。[047](047-update-screens-only-from-websocket-messages.md) が WebSocket のメッセージだけで変えると決めているのは発表の状態と現在のスライドなので、047 に反しない
- 返事の前に変えた件数と、あとから届く `exclamation_reactions_changed` の件数をどう合わせるかは、この ADR では決めない。画面を作るときに決める

### 保存

- 主キーがあるので、同じ本人が同じ種類を同時に2回付けても1行になる。`INSERT ... ON CONFLICT DO NOTHING` と `DELETE` の変わった行数で、配るかどうかを決められる
- `presentation_id` を持つと、一覧で発表のすべてのリアクションを1回の問い合わせで引ける。`exclamation_words` と同じ形である（[094](094-store-words-in-d1-and-deliver-them-only-to-presenter.md)）
- 外部キーを付けないのは `exclamations` と `exclamation_words` に合わせた。表を作り直すマイグレーションで失敗するか、行が消えるためである（[045](045-keep-scripts-as-json-column-and-exclamations-in-separate-table.md)）
- 「！」を D1 に置く決定（[067](067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)）に合わせて、「！」に付くリアクションも D1 に置いた。件数を別に持つと、行と件数の2か所を揃えて書く必要がある

### 配信

- 変わった1種類の件数や増減だけを配ると、取りこぼしたメッセージの分は次の一覧まで直らない。全種類の件数を配ると、同じコメントに次の変化があったときに、すべての種類が正しい数に戻る
- 同時に付けると、保存、数える、配るの順が前後して、古い件数があとに届くことがある。次の変化で直るので、備えていない。試してはいない
- 仕様書の「発表画面に映る画面」はリアクションの件数を出さないので、`screen` の接続には配らない。付けたときと外したときのメッセージが `presenter` と `join` の接続に届き、`screen` の接続には届かないことを、テストで確かめた

## 検討したほかの案

### 画面が参加リンクごとに乱数の ID を作り、ヘッダーで送る

画面が localStorage に ID を置き、一覧、付ける、外すのリクエストにヘッダーで付ける案である。ヘッダーを zod で確かめると Hono RPC の型に出るので、送り忘れを型で見つけられる。振り返り画面の一覧のように ID の要らない呼び出しもあるので、一覧ではヘッダーを省けるようにすることになり、そこでの付け忘れは型では見つからない。画面の側に ID を作って送る処理が要るので、採用しなかった。

### 押すたびに付け外しが入れ替わる1本のルート

画面が付いているかを知らなくても送れる。再送や連打で状態が逆になるので、採用しなかった。

### 件数を Durable Object に持つ

一覧のたびに D1 で数えずに済む。「！」は D1 にあるので、リアクションだけを Durable Object に置くと、一覧を作るのに2か所を読み合わせることになる。採用しなかった。

### `screen` の接続にも配る

接続の種類で分けずに、すべての接続に配る案である。発表画面に映る画面は件数を使わないので、採用しなかった。
