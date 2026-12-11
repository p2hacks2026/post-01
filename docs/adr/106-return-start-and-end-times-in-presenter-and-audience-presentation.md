# 開始と終了の時刻は、発表者用と聴取者用の発表を引く応答で返す

## 状態

置き換え済み（[112-return-last-presenting-time-and-end-time-in-presenter-and-audience-presentation.md](112-return-last-presenting-time-and-end-time-in-presenter-and-audience-presentation.md) を参照）

## 背景

開始と終了の時刻を返す応答は [068](068-return-start-and-end-times-in-presenter-presentation.md) で決めていた。068 は表示用と聴取者用の発表を引く応答には時刻を入れないとしていた。仕様書の「[振り返り画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-2)」に、終了した発表の参加リンクで開く聴取者用の表示が加わった。この表示も日付と時間を出す。068 のこの1行が変わるので、068 を全体で置き換える。

068 を書いたときの背景は次のとおりである。

仕様書の「[振り返り画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-2)」と「[HTML 出力](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-40)」は、日付と、発表の開始と終了の時間を出す。どちらも発表者が終了後に見る。仕様書は「開始」がどの時点かを書いていない。

発表中になった時刻、経過時間を最後に始めた時刻、終了した時刻は、発表ごとの Durable Object に保存している（[067](067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)）。「！」の一覧を返すルートは、「！」の時間の表示に使う起点（`timeOrigin`）を返す。起点は経過時間を最後に始めた時刻か、経過時間を一度も始めていなければ発表中になった時刻である。

決める必要があったのは次の3つである。

- 「開始」をどの時刻にするか
- 時刻を返すルート
- 準備中と発表中の発表で返す値

## 決めたこと

- 開始の時刻は発表中になった時刻にする。経過時間を始めた時刻にはしない
- 発表者用の発表を引く応答（`GET /api/presenter/:presenterToken` の `PresenterPresentation`）と、聴取者用の発表を引く応答（`GET /api/join/:joinCode` の `AudiencePresentation`）に、`startedAt`（発表中になった時刻）と `endedAt`（終了した時刻）を入れる
- どちらも Unix 時刻のミリ秒で、型は `number | null` にする
- Durable Object に保存した値をそのまま返す。準備中は両方が null、発表中は `endedAt` だけが null になる
- 聴取者用の応答には発表の状態によらず入れる
- 表示用の発表を引く応答には入れない
- 終了の操作の応答と、WebSocket の `state_changed` には入れない

## 理由

### 「開始」の時刻

- 経過時間を始めた時刻は、0:00に戻してから始め直すと書き換わる。発表の開始の時刻としては、発表中になった時刻のほうが動かない
- 経過時間を始めた時刻を「開始」にすると、`timeOrigin` と同じ値を別の名前で返すことになる
- 発表中になった時刻も、経過時間を一度も始めなかった発表では `timeOrigin` と同じ値になる。指している時点が違うので、別の値として返す

### 返すルート

- 発表者用 URL を開くと、状態で画面を切り替える部分が、発表者用の発表を引く API を呼ぶ（[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md)）。時刻をこの応答に入れれば、終了した発表を開いたときは、その応答に両方の時刻が入っている
- 発表中に開いたまま終了した画面では、開いたときの応答の `endedAt` は null である。振り返り画面に切り替わったあとに、発表を引き直す必要がある。時刻を別のルートで返しても、終了したあとに取りに行く必要があることは変わらない
- 発表者用の発表を引くハンドラーは、もともと Durable Object の `getProgress` を呼んでいる。時刻を足しても、Durable Object の呼び出しは増えない
- 経過時間の状態を別のルートにしたのは、つなぎ直したときに経過時間だけを取り直すためである（[051](051-hold-elapsed-time-as-start-time-and-serve-it-on-its-own-route.md)）。終了した発表の時刻は終了のあとに変わらないので、取り直す必要がない
- 振り返り画面の部品は時刻を `startedAt` と `endedAt` の props で受け取る（PR #160）。応答のキーの名前をこれにそろえた
- 準備中、発表中、終了の発表を引いたとき、どれも200で、上の値が返ることをテストで確かめた。開始して終了した発表では、`endedAt` が `startedAt` 以上になることもテストで確かめた
- `AppType` から作ったクライアントで、応答の `startedAt` と `endedAt` が `number | null` と推論されることを、型チェックで確かめた

### 聴取者用の応答にも入れる

- 参加リンクを開くと、状態で画面を切り替える部分が、聴取者用の発表を引く API を呼ぶ（[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md)）。時刻をこの応答に入れれば、終了した発表を開いたときは、その応答に両方の時刻が入っている
- 聴取者用の発表を引くハンドラーも、もともと Durable Object の `getProgress` を呼んでいる。時刻を足しても、Durable Object の呼び出しは増えない
- 振り返り画面の部品は時刻を `startedAt` と `endedAt` の props で受け取る。聴取者用の応答のキーの名前と値を、発表者用の応答と同じにした
- 準備中、発表中、終了の発表を参加リンクの文字列で引いたとき、どれも200で、上の値が返ることをテストで確かめた
- `AppType` から作ったクライアントで、聴取者用の応答の `startedAt` と `endedAt` が `number | null` と推論されることを、型チェックで確かめた

### 入れない応答

- 時刻を出すのは振り返り画面と HTML 出力である。仕様書には、表示用 URL の画面に時刻を出す記述がない
- 値を変える操作の応答は成否を画面に出すことにだけ使う（[047](047-update-screens-only-from-websocket-messages.md)）。成功のときに返す型は1つにそろえてある（[061](061-change-durable-object-values-with-one-sync-method-per-operation.md)）

### 068 から書き写した決定

- 聴取者用の応答に入れることのほかは、068 の決定を変えていない
- 発表者用の応答のテストが今回も通ることを確かめた。発表者用の応答の型の推論は 068 を書いたときに確かめたもので、今回は確かめ直していない

## 検討したほかの案

### 「！」の一覧の応答（`ExclamationList`）に入れる

時間の起点と同じ応答に時刻がそろう。068 では、`ExclamationList` が聴取者用の一覧と同じ型で、発表者用の型を分けることになるので、採用しなかった。聴取者用にも時刻を返すので、この理由は当たらなくなった。発表者用の応答と、それを読む画面を変えることになるので、今回も採用しなかった。

### 時刻だけを返すルートを足す

発表を引く応答の型を変えずに済む。振り返り画面が呼ぶ API が1つ増える。終了のあとに変わらない値なので、別のルートで取り直す場面がない。採用しなかった。

### 開始の時刻を、経過時間を最後に始めた時刻にする

振り返り画面の「開始」と「！」の時間の起点が同じ時点になる。`timeOrigin` と同じ値を別の名前で返すことになるので、返すとしたら終了した時刻だけになる。0:00に戻してから始め直すと開始の時刻が変わるので、採用しなかった。

### 聴取者用の応答には、終了した発表のときだけ入れる

準備中と発表中の応答が変わらない。応答の型を状態で分けることになる。発表名と発表者名と同じ理由で、採用しなかった（[105](105-keep-presentation-and-presenter-names-in-presentations.md)）。

### 終了した発表の振り返り用のルートを足す

発表と「！」の一覧をまとめて返すルートを足す案である。発表名と発表者名と同じ理由で、採用しなかった（[105](105-keep-presentation-and-presenter-names-in-presentations.md)）。
