# 画面は WebSocket で5秒ごとに `"ping"` を送り、Durable Object は自動応答で `"pong"` を返す

## 状態

有効

## 背景

WebSocket は Durable Objects の Hibernation WebSocket API で書き、サーバーから画面への配信に使う（[021](021-send-operations-over-http-and-deliver-over-websocket.md)）。接続が切れていないかを確かめるメッセージは、[048](048-do-not-send-heartbeat-messages-over-websocket.md) で送らないと決めていた。画面は接続が切れたことを `close` で知っていた（[052](052-connect-websocket-with-hook-and-reconnect-with-backoff.md)）。

発表中に発表者の PC の Wi-Fi を別のネットワークに切り替えると、切り替えたあとも発表者ツール画面と発表画面のスライドが替わらなくなった。「接続が切れました」も出なかった。古い接続には `close` が届かず、画面はつながっているつもりのまま、つなぎ直さなかった。発表者ツール画面は WebSocket で届いた今の番号から次の番号を作るので、同じ番号を送り続け、先に進まなかった。048 の理由で「`close` のイベントがすぐには起きないことがある」と考えていたことが、本番で起きた。

仕様書の「[状態と遷移](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=102-2)」は、通信が切れた画面が、切れていることを画面に出し、自動でつなぎ直すことを求めている。

## 決めたこと

- 画面は、WebSocket が開いている間、5秒ごとに文字列の `"ping"` を送る
- Durable Object は constructor で `setWebSocketAutoResponse` を設定し、`"ping"` に `"pong"` を返す
- 画面は `"ping"` を送ってから次の `"ping"` を送るときまでに何も届いていなければ、`close` を待たずに接続を閉じ、切れたとみなす。届いたものが `"pong"` でなくてもよい
- 回線がつながったとき（`online`）と、タブが見えるようになったとき（`visibilitychange` で `visible`）は、次の `"ping"` を待たずにすぐ送り、そこから5秒待つ。返事を待っている `"ping"` があるときは、すぐには送らない
- タブが隠れている間も `"ping"` を送り続ける
- 画面は `"pong"` を `onMessage` に渡さない
- `online` と `visibilitychange` のイベントは `src/features/sync/presentation-connection.ts` で受け取り、`openConnection` が返す `check` を呼ぶ
- 切れたとみなしたあとのつなぎ直しは [142](142-connect-websocket-with-hook-and-reconnect-on-close-or-missing-ping-reply.md) で決める

## 理由

- ブラウザーの `WebSocket` のメソッドは `close()` と `send()` だけで、プロトコルの ping フレームを送るメソッドはない（[WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)）。画面から確かめるには、アプリのメッセージを送る必要がある。048 で確かめたことで、今回は確かめ直していない
- `setWebSocketAutoResponse` は、Hibernation 中の Durable Object を起こさずに、決めておいた文字列を受け取ると、決めておいた文字列を返す（[Durable Object State](https://developers.cloudflare.com/durable-objects/api/state/)）。この応答には経過時間の課金がかからない（[Pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)）。048 で読んだことで、今回は読み直していない
- `close` が届かない切断を、データだけを捨てる中継で手元に作った。中継は接続を切らずにデータを捨て、新しい接続は通す。ビルドしたものを `vite preview` で動かし、発表者ツール画面と発表画面を開いて試した
  - ハートビートを足す前のコードでは、Chromium、Firefox、WebKit のどれも、90秒たっても `close` が起きず、「接続が切れました」も出なかった。ハートビートを足す前の調査で各1回試した結果で、今回は試し直していない
  - この決定のコードでは、データを捨て始めてから6.7〜9.9秒で「接続が切れました」が出た。7.5〜10.7秒で、捨て始めた1秒後に替えたスライドに追いついた（3つのブラウザーで7回）
  - 追いついたあと、発表者ツール画面の「次のスライドへ進む」を2回押すと、2回とも発表画面が替わった
- 間隔を5秒にすると、切れてから気付くまで5〜10秒になる。ハートビートを足す前の調査の試作では、追いつくまで、10秒の間隔で13〜20秒、5秒の間隔で7〜11秒だった
- 返事を待つ長さを間隔と同じにすると、タイマーは1本で済む。正常な接続で10分流し、誤って閉じたことはなかった（3つのブラウザーで、前に出ているタブ）
- ブラウザーが隠れたタブのタイマーを間引いても、送るのと判定が一緒に延びるので、誤って閉じない。Playwright をつながずに起動した Chromium で、画面の外に置いたウィンドウに発表者ツール画面と後ろのタブの発表画面を開き、11分おいた。`"pong"` の間隔は最大60秒に延びたが、3本の接続はどれも閉じず、つなぎ直しも起きなかった
- 間引かれている間は、切れてから気付くまでが、延びた間隔の2回分ほどかかる見込みである（推測）。見えるようになったときにすぐ確かめるのは、このためでもある
- すぐ送る `"ping"` で判定まですると、定期の `"ping"` の直後に呼ばれたとき、返事が届く前に正常な接続を閉じる。そのため、すぐ送るときは送って待ちを始め直すだけにした
- 返事を待っている `"ping"` があるときにすぐ送ると、判定が延びる。そのため送らない
- Chromium で `online` と `visibilitychange` のイベントを起こすと、その場で `"ping"` を送った。`visibilityState` が `hidden` のときの `visibilitychange` では送らなかった
- 隠れている間も送ると、隠れている間に切れても、見えたときにはつなぎ直しが済んでいる。止める処理も要らない
- `"pong"` でなくても、配信のメッセージが届いたなら、接続は生きている
- `online` と `visibilitychange` は `window` と `document` のイベントで、テストを動かす workerd にはない（[009](009-test-with-vitest.md)）。聞く処理を `presentation-connection.ts` に置くと、`openConnection` は偽の WebSocket と偽のタイマーでテストできる
- 1本の接続が送る `"ping"` は、1時間に720通である。受け取った `"ping"` が Durable Objects の要求の数にどう数えられるかは、確かめていない
- 返事がないと閉じること、何か届けば閉じないこと、すぐ送るときの動きを、偽のタイマーでテストした。Durable Object が `"ping"` に `"pong"` を返すことも、テストで確かめた

## 検討したほかの案

### ping を送らない

[048](048-do-not-send-heartbeat-messages-over-websocket.md) の形である。作るものは少ないが、`close` が届かない切断に気付けず、発表が止まる。採用しなかった。

### 10秒ごとに送る

送る数は半分になる。気付くまで最大20秒かかり、そのあいだ発表者ツール画面で押してもスライドが進まない。採用しなかった。

### タブが隠れている間は送らない

隠れている間の `"ping"` は減る。止める処理が要り、隠れている間に切れると、見えるまで気付かない。発表画面のウィンドウが後ろに回ることもある。採用しなかった。
