# WebSocket の接続が切れていないかを確かめるメッセージは送らない

## 状態

置き換え済み（[141-send-ping-every-5-seconds-and-answer-pong-with-durable-object-auto-response.md](141-send-ping-every-5-seconds-and-answer-pong-with-durable-object-auto-response.md) を参照）

## 背景

WebSocket は Durable Objects の Hibernation WebSocket API で書き、サーバーから画面への配信に使う。接続が切れていないかを確かめるメッセージを送るかどうかは決めていなかった（[021](021-send-operations-over-http-and-deliver-over-websocket.md)）。

仕様書の「[状態と遷移](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=102-2)」は、通信が切れた画面が、切れていることを画面に出し、自動でつなぎ直すことを求めている。

## 決めたこと

- 画面もサーバーも、接続が切れていないかを確かめるメッセージを送らない
- Durable Object に `setWebSocketAutoResponse` を設定しない
- 画面が接続の切れたことをどう知るかと、つなぎ直しの作り方は、この ADR では決めない

## 理由

- ブラウザーの `WebSocket` のメソッドは `close()` と `send()` だけで、プロトコルの ping フレームを送るメソッドはない（[WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)）。画面から確かめるには、アプリのメッセージを送る必要がある
- MDN によると、クライアントかサーバーが接続を閉じたときと、エラーで接続が閉じたときに、`close` のイベントが起きる（[Writing WebSocket client applications](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications)）
- 端末のスリープなどで接続が切れたとき、`close` のイベントがすぐには起きないことがあると考えた。確かめてはいない。気づくのが遅れても、つなぎ直したあとの `snapshot` で今の状態に戻る（[047](047-update-screens-only-from-websocket-messages.md)）
- 作るものを少なくすることを優先した

## 検討したほかの案

### 画面が `"ping"` を送り、Durable Object が `setWebSocketAutoResponse` で `"pong"` を返す

`setWebSocketAutoResponse` は、Hibernation 中の Durable Object を起こさずに、決めておいた文字列を受け取ると、決めておいた文字列を返す（[Durable Object State](https://developers.cloudflare.com/durable-objects/api/state/)）。この応答には経過時間の課金がかからない。受け取ったメッセージがリクエストの数に入るかは、ドキュメントに書かれていなかった（[Pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)）。切れたことに早く気づけるが、送る間隔と、切れたと判定する処理を画面に作る必要があるので、採用しなかった。
