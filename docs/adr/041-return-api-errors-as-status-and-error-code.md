# API の失敗は、ステータスコードと `{ error: コード }` の JSON で返す

## 状態

置き換え済み（[139-return-api-errors-as-status-and-error-code-including-comment-not-found.md](139-return-api-errors-as-status-and-error-code-including-comment-not-found.md) を参照）

## 背景

API は Hono で書き、フロントエンドからは Hono RPC で呼ぶ（[008](008-build-api-with-hono.md)）。操作は HTTP で送り、操作ごとの成否を応答で返す（[021](021-send-operations-over-http-and-deliver-over-websocket.md)）。

画面は失敗の理由によって出すものを変える。発表が見つからないとき、発表の状態が操作と合わないとき、入力が正しくないときを、応答から見分ける必要があった。失敗の応答の形は決めていなかった。

## 決めたこと

- 失敗の応答はステータスコードと `{ "error": "<コード>" }` の JSON で返す
- コードは英語の snake_case で書く。コードの型は `shared/api-error.ts` に置く
- ステータスコードとコードを次のように対応させる

| ステータスコード | コード | 場面 |
| --- | --- | --- |
| 400 | `invalid_input` | 入力が正しくない |
| 404 | `presentation_not_found`、`slide_not_found`、`slide_image_not_found`、`not_found` | 発表、スライド、画像、ルートが見つからない |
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

- Hono RPC のドキュメントによると、`c.json()` にステータスコードを指定すると、そのステータスコードがクライアントの型に入る（[RPC](https://hono.dev/docs/guides/rpc)）。`res.status` で分岐すると本文の型が分かれ、コードがリテラルの型で推論されることを、型チェックで確かめた
- 同じドキュメントは、クライアントを使うなら `c.notFound()` を使わないように書いている。応答の型を推論できないためである（[RPC](https://hono.dev/docs/guides/rpc)）
- 台本を保存するルートは、発表が見つからないときも、スライドが見つからないときも、404を返す。本文にコードがあれば、ステータスコードが同じ失敗も見分けられる
- 発表を引く関数は URL の種類ごとに分かれていて、発表者用でない文字列では発表が見つからない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。発表者用の文字列はパスで渡す（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）ので、発表が見つからないことと発表者でないことは同じ応答になる
- 入っている Hono 5.0.0 の `validator` は、本文を JSON として読めないと、ステータスコード400の `HTTPException` を投げる。コードを読んで確かめた。`onError` でこれを `invalid_input` にし、読めない JSON を送ると400と `invalid_input` が返ることを、テストで確かめた
- ルートのないパスに404と `not_found` が返ることを、テストで確かめた
- Hono RPC のドキュメントによると、クライアントは `app.onError()` のようなエラーハンドラーの応答の型を推論しない。`ApplyGlobalResponse` を使うと、その型をすべてのルートに足せる（[RPC](https://hono.dev/docs/guides/rpc)）
- `ApplyGlobalResponse` を足す前は、クライアントで `res.status === 500` と書くと型エラーになった。足したあとは、500のときの本文のコードが `internal_error` と推論された。型チェックで確かめた
- D1 の読み出しが失敗すると500と `internal_error` が返ることを、テストで確かめた

## 検討したほかの案

### ステータスコードだけで見分ける

本文が要らない。ステータスコードが同じで理由の違う失敗を見分けられないので、採用しなかった。

### RFC 9457 の Problem Details

RFC 9457 は `application/problem+json` の JSON に `type`、`status`、`title`、`detail`、`instance` を入れる形を定めている（[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html)）。画面が使うのは失敗の種類を見分ける値1つなので、採用しなかった。
