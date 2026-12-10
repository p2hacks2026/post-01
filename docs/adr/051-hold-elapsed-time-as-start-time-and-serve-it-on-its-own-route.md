# 経過時間は始めた時刻で持ち、取る操作と変える操作を発表者用のルートに置く

## 状態

有効

## 背景

経過時間は発表が持つ。発表者ツール画面は再読み込みしても経過時間を数え直さず、複数開いたときはどの画面も同じ時間を出す必要がある。発表者は経過時間を始める操作と、止めて0:00に戻す操作をする。経過時間を始めた時刻は「！」の一覧と一緒に返す時間の起点（`shared/exclamation.ts` の `timeOrigin`）を求めるのにも使う。

操作は HTTP で送り、WebSocket は配信に使う（[021](021-send-operations-over-http-and-deliver-over-websocket.md)）。発表者だけができる操作は `/api/presenter/:presenterToken` の下に置く（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）。

保存と配信を作る前に、フロントエンドが型に合わせて画面をつなげるように、次の4つを決める必要があった。

- 経過時間の状態の形
- 始める操作と0:00に戻す操作のメソッドとパス
- 発表者ツール画面を開いたときと、つなぎ直したときに、経過時間の状態を受け取る場所
- 経過時間の状態が変わったことを配るメッセージの形

## 決めたこと

- 経過時間を最後に始めた時刻はサーバーで持つ。保存する場所は発表ごとの Durable Object である（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）
- 経過時間の状態は `{ timerStartedAt: number | null }` の形にする。`timerStartedAt` は経過時間を最後に始めた時刻で、サーバーの時計の epoch ミリ秒で持つ。止まっているときは `null` にする
- 型は `shared/timer.ts` に `PresenterTimer` として置く
- 画面は端末の今の時刻から `timerStartedAt` を引いて経過時間を数える
- ルートを次のように置く。どれも200で経過時間の状態を返す

| 操作 | メソッドとパス |
| --- | --- |
| 経過時間の状態を取る | `GET /api/presenter/:presenterToken/timer` |
| 経過時間を始める | `POST /api/presenter/:presenterToken/timer/start` |
| 経過時間を止めて0:00に戻す | `POST /api/presenter/:presenterToken/timer/reset` |

- 始める操作と0:00に戻す操作は、発表が発表中でないとき409と `invalid_state` を返す（[041](041-return-api-errors-as-status-and-error-code.md)）
- 発表者ツール画面は開いたときとつなぎ直したときに、`GET /api/presenter/:presenterToken/timer` で経過時間の状態を取る
- 経過時間の状態が変わったことは、`{ type: "timer_changed"; timerStartedAt: number | null }` のメッセージで配る。型は `shared/messages.ts` の `ServerMessage` に足す
- 画面は `GET /api/presenter/:presenterToken/timer` の応答と `timer_changed` のメッセージで、経過時間の表示を変える。始める操作と0:00に戻す操作の応答は、成否を画面に出すことにだけ使う
- 始めている経過時間をもう一度始める操作が届いたときの応答は、この ADR では決めない
- 一時停止と再開は型に入れない

## 理由

- 「！」の一覧を返すルートは、発表が終わったあとにも時間の起点を返す。始めた時刻がサーバーにあれば、どのブラウザーで開いても同じ起点を返せる
- 始めた時刻を持てば、画面ごとに今の時刻から経過時間を求められる。サーバーが毎秒配らなくても、同じ端末の時計で数えるなら、再読み込みした画面と複数の画面で同じ時間が出ると判断した。端末の時計がサーバーとずれていると、その分だけ表示がずれる
- 発表の開始と終了は、操作ごとに `POST` のルートを置いている（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）。経過時間の操作も同じ形に揃えた
- 「！」の一覧も、発表を引くルートとは別のルートで取る（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）。経過時間も別のルートにすれば、つなぎ直したときに経過時間だけを取り直せる
- `AppType` から作ったクライアントで、3つのルートのパスの引数と、200、404、409、500のときの本文の型が推論されることを、型チェックで確かめた
- 3つのルートが参加リンクの文字列では404と `presentation_not_found` を返すことを、テストで確かめた
- 状態の値をメッセージにそのまま並べる形は、`state_changed` と同じである
- つないだ直後に届く `snapshot` に入るのは、発表の状態と現在のスライドだけである（[047](047-update-screens-only-from-websocket-messages.md)）。経過時間の状態は `GET` のルートで取る
- 発表の状態と現在のスライドを変える操作の応答は、成否を画面に出すことにだけ使う（[047](047-update-screens-only-from-websocket-messages.md)）。経過時間を始める操作と0:00に戻す操作の応答も同じ扱いに揃えた
- `timer_changed` が届いたあとに、それより古い値の `GET` の応答が届くと、画面に古い値が残る。`GET` を送ってから応答が届くまでの間に経過時間の操作が入る場面はまれだと判断し、新旧を見分ける仕組みは入れなかった。まれかどうかは確かめていない。この場面の扱いは、あとで [081](081-discard-timer-response-when-timer-changed-arrived-first.md) で決めた

## 検討したほかの案

### 経過時間を画面の中だけで数える

サーバーのルートと配信が要らない。始めた時刻がブラウザーにしか残らないので、サーバーは「！」の時間の起点を求められない。採用しなかった。

### 応答にサーバーの今の時刻も入れる

画面は端末の時計とサーバーの時計のずれを直して数えられる。ずれを直さないと、端末の時計が1分進んでいるときに、経過時間を始めた直後から1:00と出る。端末の時計が大きくずれることは起きにくいと判断した。確かめてはいない。ずれると、発表者ツール画面に出す経過時間がその分だけずれる。「！」の送信時刻（`sentAt`）は画面からの入力に含まれず（`shared/exclamation.ts` の `newExclamationSchema`）、時間の起点（`timeOrigin`）もサーバーが返すので、「！」の時間は端末の時計の影響を受けない。起きにくく、影響も小さいと判断し、採用しなかった。

### `PUT /api/presenter/:presenterToken/timer` で、動いているかどうかを送る

スライドを切り替えるルートと同じく、なってほしい状態を送る形である（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）。0:00に戻す操作は、何度届いても結果が同じになる。始める操作が重ねて届いたときの応答は、この形でも別に決めることになる。開始と終了のルートと揃えるため、採用しなかった。

### 発表者用の文字列から発表を引いたときの応答に入れる

ルートが増えない。つなぎ直すたびに、スライドと台本まで取り直すことになるので、採用しなかった。

### つないだ直後のメッセージに入れる

つなぎ直したときに、HTTP のリクエストが要らない。接続の種類ごとに送り先を選べる（[049](049-pass-connection-kind-in-header-and-keep-it-in-websocket-tags.md)）ので、発表者の接続にだけ経過時間の状態を送る形は作れ、`timer_changed` のあとに古い値の `GET` の応答が届く場面も避けられると考えた。どちらも試してはいない。古い値が残る場面はまれだと判断し、取る操作のルートを変えないことを優先して、採用しなかった。

### メッセージの中で状態を入れ子にする

`{ type: "timer_changed"; timer: PresenterTimer }` の形である。`exclamation_added` と同じ書き方になる。経過時間のメッセージに入れるのは経過時間の状態だけである。`state_changed` と同じ形にそろえて、採用しなかった。
