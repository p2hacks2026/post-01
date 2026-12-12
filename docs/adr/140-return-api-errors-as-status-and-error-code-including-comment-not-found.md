# 失敗はステータスとエラーコードで返し、リアクションを付けられるコメントがないときは404と `comment_not_found` を返す

## 状態

置き換え済み（[149-return-too-many-requests-when-audience-exceeds-rate-limit.md](149-return-too-many-requests-when-audience-exceeds-rate-limit.md) を参照）

## 背景

失敗の応答の形と、ステータスコードとコードの対応は [041](041-return-api-errors-as-status-and-error-code.md) で決めていた。

コメントにリアクションを付ける操作と外す操作ができた（[138](138-identify-audience-by-cookie-and-store-comment-reactions-in-d1.md)）。リアクションを付けられるのは、その発表の文章のある「！」（コメント）だけである。ない ID の「！」、別の発表の「！」、文章のない「！」へのリアクションを断るときのコードが、041 の表になかった。041 の表に1行足すので、041 を全体で置き換える。

## 決めたこと

- ない ID の「！」、別の発表の「！」、文章のない「！」に付けるときと外すときは、404と `comment_not_found` を返す

### 041 から書き写した決定

- 失敗の応答はステータスコードと `{ "error": "<コード>" }` の JSON で返す
- コードは英語の snake_case で書く。コードの型は `shared/api-error.ts` に置く
- ステータスコードとコードを次のように対応させる。`comment_not_found` のほかは 041 と同じである

| ステータスコード | コード | 場面 |
| --- | --- | --- |
| 400 | `invalid_input` | 入力が正しくない |
| 404 | `presentation_not_found`、`slide_not_found`、`slide_image_not_found`、`comment_not_found`、`not_found` | 発表、スライド、画像、リアクションを付けられるコメント、ルートが見つからない |
| 409 | `invalid_state` | 発表の状態が操作と合わない |
| 413 | `file_too_large` | ファイルが上限を超えている |
| 415 | `unsupported_file_type` | ファイルの形式が違う |
| 426 | `upgrade_required` | WebSocket のルートに `Upgrade` ヘッダーがない |
| 500 | `internal_error` | 処理の途中で例外が起きた |

- 発表者用のパスに発表者用でない文字列を渡したときは、`presentation_not_found` を返す。発表者でないことを表すコードは作らない
- ルートは失敗を `c.json(apiError(コード), ステータスコード)` で返す。`c.notFound()` は使わない
- ルートのないパスと、処理の途中の例外にも、同じ形の応答を返す。`worker/index.ts` の `notFound` と `onError` で書く
- `onError` が返す500の応答の型は `hono/client` の `ApplyGlobalResponse` で `AppType` のすべてのルートに足す

## 理由

### `comment_not_found`

- リアクションの相手はコメントなので、文章のない「！」も「付けられるコメントが見つからない」として、ない ID と同じに扱う。どちらも仕様どおりの画面からは起きず、画面が分けて扱う理由がない
- ルートは「！」を発表の ID と組で引くので、別の発表の「！」の ID は、ない ID と同じ結果になる
- 404にしたのは、ほかの「見つからない」と揃えるためである。発表の状態が合わないときの409と、ステータスコードで見分けられる
- 文章のない「！」、ない ID の「！」、別の発表のコメントの ID に付けたときと、ない ID の「！」から外したときに、404と `comment_not_found` が返ることを、テストで確かめた

### 041 から書き写した決定

- `comment_not_found` のほかは、041 の決定を変えていない。理由と確かめたことは [041](041-return-api-errors-as-status-and-error-code.md) の「理由」にある。今回は確かめ直していない

## 検討したほかの案

### 文章のない「！」には409か400を返す

ない ID と文章のない「！」を、ステータスコードで見分けられる。仕様どおりの画面はどちらも送らないので、見分けても使う場面がない。採用しなかった。

### `exclamation_not_found` にする

「！」が見つからないことを表す名前である。文章のない「！」は見つかっているので、名前と場面が合わない。採用しなかった。

### 041 で検討した案

ステータスコードだけで見分ける案と、RFC 9457 の Problem Details は、[041](041-return-api-errors-as-status-and-error-code.md) で比べて採用しなかった。今回は比べ直していない。
