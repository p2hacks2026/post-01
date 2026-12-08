# 操作は HTTP で送り、WebSocket は Hibernation API で書いて配信だけに使う

## 状態

有効

## 背景

同期には Durable Objects を使い、発表1つにつき Durable Object を1つ作る（[020](020-sync-with-one-durable-object-per-presentation.md)）。API は Hono で書き、フロントエンドからは Hono RPC で呼ぶ（[008](008-build-api-with-hono.md)）。

ブラウザーからの操作をどの経路でサーバーに送るかと、WebSocket のサーバーを何で書くかを決める必要があった。操作ごとに、成否をブラウザーに返す必要がある。

## 決めたこと

- ブラウザーからの操作は HTTP で送り、Hono のルートで受ける。ほかの画面への配信が要る操作では、ルートから Durable Object のメソッドを呼ぶ
- WebSocket は、サーバーからブラウザーへの配信に使う。ブラウザーからの操作は WebSocket で送らない
- WebSocket のサーバーは、Durable Objects の Hibernation WebSocket API で書く。WebSocket のサーバーのライブラリは使わない
- 接続が切れていないかを確かめるメッセージを送るかどうかは、この ADR では決めない

## 理由

- 操作を HTTP で送ると、操作ごとの成否が応答で返る。WebSocket で送る場合は、送ったメッセージと返ってきたメッセージを対応づける仕組みが要ると判断した
- Hono RPC は、HTTP のルートの入力と出力の型をクライアントで推論する（[008](008-build-api-with-hono.md)）。Hono の WebSocket Helper のページには、WebSocket で送るメッセージの中身に型が付くとは書かれていなかった（[WebSocket Helper](https://hono.dev/docs/helpers/websocket)）
- Cloudflare のドキュメントは、Durable Objects で WebSocket のサーバーを書く方法として Hibernation WebSocket API を勧めている（[Use WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)）
- 待機していて Hibernation できる状態の Durable Object は、動いている時間の課金を受けない。サーバーから送る WebSocket のメッセージにも課金はない（[Pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)）
- Cloudflare の例は、接続の受け付けと全員への送信を、ライブラリなしで書いている（[Build a WebSocket server with WebSocket Hibernation](https://developers.cloudflare.com/durable-objects/examples/websocket-hibernation-server/)）
- 同じ例によると、互換日付が2026-04-07以降なら、Close フレームにはランタイムが自動で応答する。`webSocketClose` を書かない Durable Object で、開発サーバーにつないで閉じ、クライアントを強制終了したあとにつなぎ直せることを確かめた

## 検討したほかの案

### 操作も WebSocket で送る

操作ごとの成否を返すために、送ったメッセージと返ってきたメッセージを対応づける仕組みが要る。Hono RPC の型も使えないので、採用しなかった。

### PartyServer

Durable Objects の上に、接続の管理と全員への送信を足すライブラリである（[PartyServer](https://github.com/cloudflare/partykit/tree/main/packages/partyserver)）。読んだ時点で、CHANGELOG の先頭のバージョンは0.5.10だった。README には、Hibernation を既定で使うかどうかが書かれておらず、接続のタグの項目に TODO が残っていた。安定して動かすことを優先して、採用しなかった。

### Hono の WebSocket Helper

Worker で WebSocket を受けるヘルパーである（[WebSocket Helper](https://hono.dev/docs/helpers/websocket)）。Durable Objects の Hibernation WebSocket API と一緒に使う方法は書かれていなかったので、採用しなかった。

### Cloudflare Agents SDK

Durable Objects の上で、状態の同期と WebSocket を扱う SDK である（[Agents](https://developers.cloudflare.com/agents/)）。読んだページの例は AI エージェントだけだったので、採用しなかった。
