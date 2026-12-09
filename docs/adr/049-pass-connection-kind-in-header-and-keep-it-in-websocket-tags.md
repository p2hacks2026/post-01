# WebSocket の接続の種類は、ルートがヘッダーで Durable Object に渡し、接続の tags で持つ

## 状態

有効

## 背景

WebSocket でつなぐルートは、発表者用、表示用、参加リンクの3つに分かれている（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）。どのルートも、D1 で発表を引いてから、リクエストを Durable Object の `fetch` に渡す（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。031 は、Durable Object のクラスでリクエストのパスを読まないことと、WebSocket の接続のリクエストをそのまま `fetch` に渡すことを決めていた（[031](031-split-worker-and-put-shared-code-in-shared.md)）。この ADR に合わせて、031 を [050](050-split-worker-and-pass-connection-kind-to-durable-object-in-header.md) で置き換える。

発表者の画面にだけ送るメッセージのように、送り先を接続の種類で選べるようにする必要があった。Durable Object のメモリは Hibernation で消えるので、種類はメモリの外に持つ必要がある。

## 決めたこと

- 接続の種類は `presenter`、`screen`、`join` の3つにする。つないだルートの名前と同じにする
- ルートは種類を `X-Connection-Kind` ヘッダーに入れて、リクエストを Durable Object の `fetch` に渡す。画面が同じ名前のヘッダーを送ってきたときは、ルートが上書きする
- Durable Object は種類を `acceptWebSocket` の tags に入れる
- 配信は Durable Object の RPC のメソッド `broadcast` で行う。送り先の種類を渡すと、`getWebSockets` で種類ごとに接続を取り出して送る。渡さなければ、すべての接続に送る
- 種類のヘッダーがないか、3つのどれでもないときは、Durable Object は例外を投げる

## 理由

- 1つの接続には tags を10個まで付けられ、`getWebSockets` に tag を渡すと、その tag の接続だけを返す（[Durable Object State](https://developers.cloudflare.com/durable-objects/api/state/)）
- tags が Hibernation のあとも残るかは、ドキュメントに書かれていなかった。テストで `evictDurableObject` を使って Durable Object を Hibernation させたあとも、種類で絞った配信がその種類の接続にだけ届くことを確かめた
- RPC のメソッドの引数と戻り値に WebSocket を渡せるかは、ドキュメントに書かれていなかった（[Remote-procedure call](https://developers.cloudflare.com/workers/runtime-apis/rpc/)）。そのため、接続は `fetch` で渡し、種類はリクエストに入れることにした
- ルートは、どのルートでつながれたかが分かっている。ルートが種類を渡せば、Durable Object はパスを読まずに済む
- 参加リンクのルートに `X-Connection-Kind: presenter` を付けてつないでも、発表者だけに送るメッセージが届かないことを、テストで確かめた
- 表示用 URL と参加リンクは同じ文字列を使う（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）が、ルートは分かれているので、種類を3つにしても手間は増えない。表示用 URL と参加リンクに違うメッセージを送るかは、メッセージごとに決める

## 検討したほかの案

### 種類を `serializeAttachment` で持つ

接続に付けた値は、接続が生きている間は Hibernation のあとも残るとドキュメントに書かれている（[Use WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)）。種類で絞るには、すべての接続の値を読んで比べる必要がある。tags が残ることをテストで確かめられたので、採用しなかった。

### Durable Object がパスから種類を読む

ルートを変えずに済む。Durable Object のクラスでパスを読まないという決まり（[050](050-split-worker-and-pass-connection-kind-to-durable-object-in-header.md)）に反するので、採用しなかった。

### 種類を発表者用とそれ以外の2つにする

発表者用 URL かどうかで台本などを分けるには足りる。表示用 URL と参加リンクに違うメッセージを送る必要が出たときに、分け直すことになるので、採用しなかった。
