# 開始の時刻は最後に発表中になった時刻にし、発表者用と聴取者用の発表を引く応答で、終了の時刻と一緒に返す

## 状態

置き換え済み（[128-deliver-last-presenting-time-in-snapshot-and-state-changed-and-return-it-with-end-time-in-presenter-and-audience-presentation.md](128-deliver-last-presenting-time-in-snapshot-and-state-changed-and-return-it-with-end-time-in-presenter-and-audience-presentation.md) を参照）

## 背景

開始と終了の時刻を返す応答は [106](106-return-start-and-end-times-in-presenter-and-audience-presentation.md) で決めていた。106 は開始の時刻を発表中になった時刻とし、準備中は両方の時刻が null、発表中は `endedAt` だけが null になるとしていた。

発表中の発表を準備中に戻す操作と、一度開始した発表を発表中に戻す操作が加わった（[111](111-add-prepare-and-resume-and-reject-operations-in-other-states-with-invalid-state.md)）。発表に戻す操作は発表中になった時刻（`startedAt`）を書き直し、終了した時刻（`endedAt`）を null にする。準備に戻した発表では、準備中でも `startedAt` に値が入る。106 の、状態ごとに返す値の行と、開始の時刻の行が変わるので、106 を全体で置き換える。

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
- 状態を変える操作の応答と、WebSocket の `state_changed` には入れない

## 理由

### 106 から変えた決定

- 発表に戻す操作は経過時間を0:00に戻すために `startedAt` を書き直す（[111](111-add-prepare-and-resume-and-reject-operations-in-other-states-with-invalid-state.md)）。応答は保存した値をそのまま返すので、開始の時刻は最後に発表中になった時刻になる。仕様書の振り返り画面の行とも合う
- 最初に発表中になった時刻を別の値として持つ案は、下の「検討したほかの案」のとおり採用しなかった
- 一度開始した発表かどうかを見分ける値を足さずに済むよう、準備に戻した発表でも `startedAt` を消さない
- 準備に戻した発表でも `startedAt` が返るので、発表準備画面は、発表に戻す操作を出すかどうかを `startedAt` が null かどうかで決められる
- 一度も開始していない発表、発表中の発表、終了した発表を引いたときの値は、106 のときのテストが今回も通ることで確かめた。発表に戻したあとに `startedAt` が書き直され、`endedAt` が null になること、もう一度終了すると `endedAt` が `startedAt` 以上になることを、テストで確かめた

### 106 から書き写した決定

- 2つの応答に入れること、型、聴取者用の応答には状態によらず入れること、表示用の応答と、操作の応答と、`state_changed` には入れないことは、106 の決定を変えていない。理由は 106 の「理由」にある
- 発表を引くハンドラーはもともと Durable Object の `getProgress` を呼んでいるので、時刻を返しても Durable Object の呼び出しは増えない
- 応答の型の推論は 106 と 068 を書いたときに確かめたもので、今回は確かめ直していない

## 検討したほかの案

### 最初に発表中になった時刻を、別の値として残す

振り返り画面の日付を、発表をはじめて開始した日にできる。Durable Object に持つ値と応答のキーが1つずつ増える。仕様書は発表に戻った発表では最後に発表中になった時刻を出すと定めているので、採用しなかった。

### 106 で比べた案

「！」の一覧の応答に入れる案、時刻だけを返すルートを足す案、開始の時刻を経過時間を最後に始めた時刻にする案、聴取者用の応答には終了した発表のときだけ入れる案、終了した発表の振り返り用のルートを足す案は、106 で比べて採用しなかった。今回は比べ直していない。
