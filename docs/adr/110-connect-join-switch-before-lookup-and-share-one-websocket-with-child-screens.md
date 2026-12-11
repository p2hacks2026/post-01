# 参加リンクでは、状態で画面を切り替える部分が発表を引く応答を待たずに WebSocket につなぎ、その1本を子の画面に配る

## 状態

置き換え済み（[123-connect-join-switch-before-lookup-and-pass-presentation-reloaded-on-state-change-to-presenter-screens.md](123-connect-join-switch-before-lookup-and-pass-presentation-reloaded-on-state-change-to-presenter-screens.md) を参照）

## 背景

参加リンクで WebSocket につなぐ部分と、その接続を配る先は [101](101-connect-join-switch-before-lookup-and-share-one-websocket-with-child-screens.md) で決めていた。101 は、終了した発表の参加リンクで閲覧専用のコメント画面を出すとしていた。仕様書の[振り返り画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-2)に聴取者用の表示が加わり、終了した発表の参加リンクではこの表示を出すことになった（#231）。閲覧専用のコメント画面について決めた1行が変わるので、101 を全体で置き換える。

101 を書いたときの背景は次のとおりである。

状態で画面を切り替える部分は、開いたときの画面を発表を引く API の応答の状態で選び、WebSocket のメッセージが届いたあとはその状態で切り替える（[100](100-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md)）。どの部分がいつ WebSocket につなぐかは、[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md) で決めていた。切り替える部分は発表を引く API の応答を待ってからつなぎ、切り替えた先の画面は自分でもう1本つないで、発表も自分で引き直していた。

発表中の参加リンクでコメント画面を開くと、「！」の点が出るまでに、発表を引く `GET`、コメント画面が発表を引き直す `GET`、「！」の一覧の `GET` の3つを順に待っていた。一覧をつないだあとに取っていたころに本番で計ると、Chrome でも開いてから点が出るまで約1.1〜1.3秒かかり、1回の通信は0.15〜0.25秒だった。Firefox は同じ宛先への WebSocket を1本ずつ順につなぐ（#224）。

## 決めたこと

### 接続の作り方

- 切り替える部分は WebSocket の接続を `useSharedPresentationConnection` で作る。この hook は `usePresentationConnection` でつなぎ（[052](052-connect-websocket-with-hook-and-reconnect-with-backoff.md)）、届いたメッセージを `listen` で受け取り始めた部品のすべてに渡す

### 参加リンク

- 切り替える部分は開いたらすぐ、発表を引く API の応答を待たずに WebSocket につなぐ。応答が 404 か失敗だったときは、接続を閉じる
- 参加リンクの画面の接続は、切り替える部分が持つ1本だけにする。発表中のコメント画面は自分ではつながず、切り替える部分の接続を props で受け取って `listen` で「！」を受け取る
- 切り替える部分はメッセージで届いた状態と現在のスライドを持つ。発表中のコメント画面には引いた発表と現在のスライドを props で渡す。発表中のコメント画面は発表を引き直さない
- スタート画面のつなぐ部分は発表中のコメント画面を `renderComment` で受け取り、参加の記録の名前を渡して出す
- 振り返り画面の聴取者用の表示は WebSocket のメッセージを受けない。切り替える部分が持つ応答は開いたときのもので、参加リンクを開いたまま終了したときは終了の時刻が入っていない。そのため、振り返り画面に替わったときに、発表と「！」の一覧を同時に引く。発表者用の表示と同じ取り方である（[108](108-hold-multiple-views-of-one-screen-in-one-screen-with-view.md)）

### 発表者用 URL と表示用 URL

- 発表者用 URL の切り替える部分は、発表が見つかったあとにつなぐ。発表者ツール画面は自分で `usePresentationConnection` につなぎ、発表を引く API も自分で呼ぶ。1つのタブから発表への接続が2本になり、開いたときに同じ API を2回呼ぶ
- 表示用 URL はどの状態でも発表画面に映る画面を出すので、切り替える部分は WebSocket につながない

### 切れていることの表示

- 切れていることは、切り替えた先の画面が WebSocket のメッセージを受けるときはその画面が出し、受けないときは切り替える部分が `ConnectionLostNotice` で出す
- 参加リンクの発表中は、参加したかどうかをスタート画面が決めるので、切り替える部分は出さない。発表中のコメント画面が受け取った接続の状態で出す。参加する前の入力の表示では、切れていることが出ない

## 理由

- WebSocket の URL に要るのは参加コードだけで、ルートの文字列から作れる。発表を引く応答を待たずにつなぐと、応答と接続を同時に待てる
- 発表中のコメント画面が発表を引き直さなくなるので、点が出るまでに順に待つ通信は、発表を引く `GET` と「！」の一覧の `GET` の2つになる。WebSocket の接続は1つ目と同時に始まる
- 参加リンクの接続が1本になるので、Firefox で同じ宛先への接続を順に待つことがなくなる。切り替える部分と子の画面がメッセージを同じ順で受け取るので、[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md) で受け入れた、2本の接続で一瞬だけ違う状態を出すずれもなくなる
- `snapshot` はつないだ直後に1回だけ届くので、あとから表示された画面は受け取れない。切り替える部分が開いたときから状態と現在のスライドを持ち、props で渡せば、子の画面はつないだ直後の値を知らなくてよい
- 存在しない発表の WebSocket のルートは 404 を返し（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）、`usePresentationConnection` は切れるとつなぎ直し続ける。発表を引く API の応答が 404 なら接続を閉じるので、つなぎ直すのは応答が届くまでの間だけになる。最初のつなぎ直しは1秒後で、応答は0.15〜0.25秒で届くので、つなぎ直す前に閉じることが多いと見込んでいる
- 発表中のコメント画面は開いたらすぐ「！」の一覧を取り、つながったとき（`onOpen`）にも取り直す（#223）。開いたときにすでにつながっていると `onOpen` は呼ばれない。そのときも一覧を取りに行くのと同じ effect で `listen` を始めるので、そのあとに届く「！」は落とさない。一覧の取り方は `followExclamations` に分け、偽の接続と偽の取得でテストした
- 届いたメッセージを部品に配る処理は React に依存しない `createConnectionListeners` に分け、あとから受け取り始めた部品にはそれより後のメッセージだけが渡ることをテストした
- 接続は props で渡す。受け取るのは発表中のコメント画面だけで、切り替える部分から2段下にある。Context にすると、どの画面が接続を使うかが props から見えなくなる
- 発表者用 URL は #224 の範囲の外で、点が出るまでの時間を計っていないので、これまでの形のままにした。切り替える部分の接続は `useSharedPresentationConnection` で作るが、受け取るのは切り替える部分だけである

## 検討したほかの案

### 切り替えた先の画面が自分でつなぎ、発表も自分で引き直す

[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md) の形である。発表を引く `GET` を2回順に待ち、参加リンクから接続が2本になる。点が出るまでの待ちを減らせないので、採用しなかった。

### 発表中のコメント画面が、発表の引き直しを「！」の一覧と同時に送る

順に待つ通信は2つになり、[098](098-reload-presentation-with-lookup-hook-on-slides-changed-and-reconnect.md) の引き直しの決まりも変えずに済む。同じ発表を2回引くことは残る。コメント画面が表示されたあとは `snapshot` が届かないので、引き直した応答と、そのあとに届くメッセージから現在のスライドを組み立てることになる。採用しなかった。

### 接続を Context で配る

スタート画面のつなぐ部分の props を変えずに済む。どの画面が接続を使うかが props から見えなくなり、Storybook で表示するときも Provider が要るので、採用しなかった。
