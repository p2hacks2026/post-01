# 開始の時刻は最後に発表中になった時刻にし、発表者用と聴取者用の発表を引く応答で終了の時刻と一緒に返し、`snapshot` と `state_changed` でも配る

## 状態

有効

## 背景

開始と終了の時刻をどこで返すかは [112](112-return-last-presenting-time-and-end-time-in-presenter-and-audience-presentation.md) で決めていた。112 は2つの時刻を発表者用と聴取者用の発表を引く応答に入れ、WebSocket の `state_changed` には入れないとしていた。

仕様書の「[スタート画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=115-2)」は、一度始まった発表が準備に戻っている間、待機の表示に「発表が再開するまでお待ちください」と出すと定めている。参加リンクの画面は一度開始した発表かどうかを知る必要がある。

一度開始した発表かどうかは、`startedAt` が null かどうかで見分ける（[111](111-add-prepare-and-resume-and-reject-operations-in-other-states-with-invalid-state.md)）。参加リンクの切り替える部分は開いたときに発表を引き、そのあとは状態が変わっても引き直さない（[129](129-reload-presentation-on-slides-changed-and-reconnect-and-in-presenter-switch-on-state-or-start-time-change.md)）。開始前に参加した聴取者では、開いたときの応答の `startedAt` が null のまま残る。`state_changed` に入れない1行が変わるので、112 を全体で置き換える。

112 を書いたときの背景は次のとおりである。

開始と終了の時刻を返す応答は [106](106-return-start-and-end-times-in-presenter-and-audience-presentation.md) で決めていた。106 は開始の時刻を発表中になった時刻とし、準備中は両方の時刻が null、発表中は `endedAt` だけが null になるとしていた。

発表中の発表を準備中に戻す操作と、一度開始した発表を発表中に戻す操作が加わった（[111](111-add-prepare-and-resume-and-reject-operations-in-other-states-with-invalid-state.md)）。発表に戻す操作は発表中になった時刻（`startedAt`）を書き直し、終了した時刻（`endedAt`）を null にする。準備に戻した発表では、準備中でも `startedAt` に値が入る。

仕様書の「[振り返り画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-2)」と「[HTML 出力](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-40)」は、日付と、発表の開始と終了の時間を出す。発表に戻った発表では、最後に発表中になった時刻と、最後に終了した時刻を出すと定めている。

## 決めたこと

- 開始の時刻は最後に発表中になった時刻にする。発表に戻す操作のたびに書き直す。経過時間を始めた時刻にはしない
- 発表者用の発表を引く応答（`GET /api/presenter/:presenterToken` の `PresenterPresentation`）と、聴取者用の発表を引く応答（`GET /api/join/:joinCode` の `AudiencePresentation`）に、`startedAt` と `endedAt` を入れる
- どちらも Unix 時刻のミリ秒で、型は `number | null` にする
- Durable Object に保存した値をそのまま返す
- 一度も開始していない発表では、両方が null になる。一度開始した発表では、準備中でも `startedAt` に値が入る
- `endedAt` に値が入るのは、終了している間だけである。発表に戻すと null に戻り、もう一度終了すると、そのときの時刻が入る
- 聴取者用の応答には発表の状態によらず入れる
- 表示用の発表を引く応答には入れない
- 状態を変える操作の応答には入れない
- WebSocket の `snapshot` と `state_changed` に `startedAt` を入れ、3種類すべての接続に配る。`endedAt` は入れない
- メッセージの型は `shared/messages.ts` の `DeliveredProgress`（状態、現在のスライド、`startedAt`）にする
- 参加リンクの画面は一度開始した発表かどうかを、メッセージで届いた `startedAt`（届く前は引いた応答の値）で見分ける

## 理由

### 112 から変えた決定

- 画面は発表の状態を WebSocket のメッセージで変える（[047](047-update-screens-only-from-websocket-messages.md)）。状態を知らせるメッセージに `startedAt` が入っていれば、待機の表示は、状態が変わったのと同じメッセージで見出しを選べる。発表を引く `GET` を待たず、`GET` が失敗したときに見出しが変わらない場面もない
- つないだ直後とつなぎ直したあとに届く `snapshot` にも入れるので、準備に戻っている間に参加リンクを開いた聴取者にも、切れている間に準備に戻った発表にも、同じ値が届く
- `endedAt` を使うのは振り返り画面と HTML 出力である。振り返り画面は替わったときに発表を引くので（[130](130-connect-join-switch-before-lookup-and-pass-presentation-reloaded-on-state-change-to-presenter-screens.md)）、メッセージに入れなくてよい
- 106 が `state_changed` に入れなかったのは、時刻を出すのが振り返り画面と HTML 出力だけだったためである。待機の表示が `startedAt` を使うようになり、この前提が変わった
- 開始、終了、準備に戻す操作、発表に戻す操作の `state_changed` と、`snapshot` に `startedAt` が入ることを、Durable Object のテストで確かめた。準備に戻したあとにつないだ接続の `snapshot` に、null でない `startedAt` が入ることも確かめた
- 開始前に参加した聴取者が、準備に戻した発表で「発表が再開するまでお待ちください」を見ることを、手元の開発サーバーで確かめた
- 発表画面に映る画面はメッセージの状態と現在のスライドだけを読む。キーが増えても動きは変わらないことを、テストが通ることで確かめた

### 112 から書き写した決定

- 2つの応答に入れること、型、保存した値をそのまま返すこと、状態ごとに入る値、聴取者用の応答には状態によらず入れること、表示用の応答と操作の応答には入れないことは、112 の決定を変えていない。理由は 112 と 106 の「理由」にある。今回は確かめ直していない

## 検討したほかの案

### 参加リンクの切り替える部分が、`state_changed` で発表を引き直す

メッセージの形は変えずに済む。引き直しを待つ間は「発表が始まるまでお待ちください」が出てから替わり、引き直しが失敗すると替わらない。採用しなかった。

### 現在のスライドが null かどうかで見分ける

一度開始すると、準備に戻しても現在のスライドに最後に出していたスライドの番号が残るので、値はメッセージで届く。111 は、待機の表示が準備中の `currentSlide` を使わないことを前提に、準備に戻しても現在のスライドを残すと決めた。発表者側は `startedAt` で見分けるので、見分け方が2通りになる。採用しなかった。

### 一度開始したかを表す真偽値をメッセージに足す

111 は見分けるための値を足さず、`startedAt` で見分けると決めている。`startedAt` を配れば同じことが分かるので、採用しなかった。

### 112 で比べた案

最初に発表中になった時刻を別の値として残す案は、112 で比べて採用しなかった。106 で比べた案も含め、今回は比べ直していない。
