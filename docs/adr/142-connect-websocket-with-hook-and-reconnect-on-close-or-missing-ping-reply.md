# 画面は WebSocket に hook でつなぎ、`close` か ping の返事がないことで切れたと知り、間隔を1秒から倍ずつ5秒まで延ばしてつなぎ直す

## 状態

有効

## 背景

画面が WebSocket につなぐ形とつなぎ直す間隔は、[052](052-connect-websocket-with-hook-and-reconnect-with-backoff.md) で決めていた。052 では切れたことを WebSocket の `close` で知るとしていた。Wi-Fi を切り替えたときのように `close` が届かない切断に気付くため、画面が `"ping"` を送り、返事がなければ閉じることにした（[141](141-send-ping-every-5-seconds-and-answer-pong-with-durable-object-auto-response.md)）。切れたと知る方法の1行が変わるので、052 を全体で置き換える。

052 を書いたときの背景は次のとおりである。

WebSocket はサーバーからブラウザーへの配信だけに使う（[021](021-send-operations-over-http-and-deliver-over-websocket.md)）。WebSocket のルートは発表者用 URL、表示用 URL、参加リンクごとに1つずつある（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）。サーバーが送るメッセージの型は `shared/messages.ts` の `ServerMessage` である。

複数の画面が WebSocket につなぐ。接続が切れたら、切れていることを画面に出し、自動でつなぎ直す必要がある。つなぎ直したあとに「！」を取り直すかどうかは、画面ごとに違う。画面から接続を使う形と、つなぎ直す間隔は決めていなかった。

## 決めたこと

- WebSocket につなぐ処理は `src/features/sync/` に置く（[013](013-split-frontend-into-routes-screens-features-components.md)）。画面は `usePresentationConnection` の hook でつなぐ
- hook にはつなぐ先と、`onOpen` と `onMessage` のハンドラーを渡す。つなぐ先は `presenter`、`screen`、`join` のどれかと、URL から読んだ文字列で指定する
- hook は接続の状態を返す。状態は最初につないでいる間の `connecting`、つながっている間の `open`、つなぎ直している間の `reconnecting` の3つにする
- hook は届いたメッセージを種類で振り分けず、`ServerMessage` のまま `onMessage` に渡す。発表の状態や「！」は画面が持つ
- つながったことは WebSocket の `open` で判断し、開くたびに `onOpen` を呼ぶ。2回目以降に開いたときは、つなぎ直したことを `onOpen` の引数で渡す
- 切れたことは、WebSocket の `close` か、`"ping"` の返事がないこと（[141](141-send-ping-every-5-seconds-and-answer-pong-with-durable-object-auto-response.md)）で知る
- 返事がなくて閉じた接続には、あとから `close` が届いても、つなぎ直しを重ねない
- 切れたら、間隔を1秒から倍ずつ5秒まで延ばしてつなぎ直す。間隔には短くする向きにだけ最大4分の1のゆらぎを付ける。つながったら1秒に戻す。回数の上限は設けない
- WebSocket の URL は Hono RPC の `$url()` で作り、プロトコルを `ws:` か `wss:` に替える

## 理由

- 返事がないときも `close` のときと同じ間隔でつなぎ直すと、状態は同じく `reconnecting` になり、画面に「接続が切れました」が出る。手元で、`close` が届かない切断から、知らせが出て、つなぎ直し、今のスライドに追いついた（[141](141-send-ping-every-5-seconds-and-answer-pong-with-durable-object-auto-response.md)）
- 返事がなくて閉じた接続のハンドラーを外すと、あとから `close` が届いても、つなぎ直しは1本だけになる。テストで確かめた

以下は 052 の理由で、今回は確かめ直していない。

- hook が発表の状態を持たず、メッセージと `onOpen` を渡すだけにすると、「！」を取り直すかどうかのような画面ごとの違いが hook に入らない
- メッセージを振り分けないので、`ServerMessage` に種類が増えても、この hook を変えずに済む
- `open` で判断すると、サーバーが最初にどのメッセージを送るかに左右されない
- 間隔は1秒、2秒、4秒のあとは5秒ずつになる。サーバーが復旧してから長くても5秒でつながる。上限を30秒にすると、長く切れたあとにつながるまで最大30秒かかる
- 多くの画面の接続が同時に切れたとき、ゆらぎがあれば、つなぎ直す時刻がそろわないと見込んでいる。試してはいない
- 入っている Hono 5.0.0 の RPC のクライアントで `$ws` を使えるのは、`upgradeWebSocket` で書いたルートだけである。WebSocket のルートは Durable Object にリクエストを渡すだけで、`upgradeWebSocket` を使っていない。コードを読んで確かめた
- 接続とつなぎ直しの処理を React に依存しない関数に分けて、偽の WebSocket と Vitest の偽のタイマーでテストした。テストは workerd の中で動く（[009](009-test-with-vitest.md)）
- 開発中は `StrictMode` で effect が2回走る。開く前に閉じた接続はつなぎ直さないことを、テストで確かめた
- ビルドしたものを `vite preview` で動かし、ブラウザーで hook を使う仮のページを開いた。サーバーを止めると状態が `reconnecting` になった。起動し直すと、ページを読み込み直さずにつながり、`onOpen` の引数でつなぎ直したことが渡った。hook を使う部品を外すと接続が閉じ、そのあと hook はつなぎ直さなかった
- `vite` の開発サーバーでは、起動し直すと Vite の開発用のクライアントがページを読み込み直す。hook がつなぎ直すことの確認には使えなかった

## 検討したほかの案

### hook を作らず、関数だけを出す

`connectPresentation(target, handlers)` が接続を閉じる関数を返す形である。接続の状態を React の state に入れる処理を、画面ごとに書くことになる。採用しなかった。

### hook が発表の状態と現在のスライドも持つ

画面のコードは短くなる。「！」の扱いのような画面ごとの違いを、hook が抱えることになる。採用しなかった。

### 2秒ごとにつなぎ直す

間隔の計算が要らない。多くの画面の接続が同時に切れたとき、つなぎ直す時刻がそろうと見込んだ。採用しなかった。

### 間隔を1秒から倍ずつ30秒まで延ばす

サーバーが落ちている間のリクエストは減る。長く切れたあとにつながるまで、最大30秒かかる。採用しなかった。
