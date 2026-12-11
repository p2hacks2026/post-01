# 開いたときの画面は発表を引く API の応答の状態で選び、WebSocket のメッセージが届いたあとはその状態で切り替える

## 状態

置き換え済み（[099-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md](099-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md) と [100-connect-join-switch-before-lookup-and-share-one-websocket-with-child-screens.md](100-connect-join-switch-before-lookup-and-share-one-websocket-with-child-screens.md) を参照）

## 背景

発表者用 URL、表示用 URL、参加リンクは、発表の状態で出す画面が変わる。決まりは仕様書の「[状態と遷移](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=102-2)」の「状態ごとに開く画面」にある。開いている画面は、状態が変わると読み込み直さなくても切り替わる。発表が見つからない URL では「発表が見つかりません」と出す。

画面は発表の状態を WebSocket で届いたメッセージだけで変える（[047](047-update-screens-only-from-websocket-messages.md)）。発表を引く API の応答にある状態と、つないだ直後の `snapshot` をどう使い分けるかは決めていなかった。

決める必要があったのは次の2つである。

- 開いたときの画面を、発表を引く API の応答と `snapshot` のどちらで選ぶか
- 状態で画面を切り替える部分と、切り替えた先の画面のどちらが WebSocket につなぐか

## 決めたこと

- 状態で画面を切り替える部分は `src/screens/presentation-switch/` に置く。ルートは URL から読んだ文字列をこの部分に props で渡す
- 開いたときは、発表を引く API（`GET /api/presenter/:presenterToken`、`GET /api/join/:joinCode`、`GET /api/screen/:joinCode`）を呼ぶ。404 なら「発表が見つかりません」を出す
- 発表が見つかったら、応答の状態で画面を選んで出し、そのあとで WebSocket につなぐ
- `snapshot` か `state_changed` が届いたら、それ以降はメッセージの状態だけで画面を選ぶ。発表を引く API の応答の状態には戻らない
- 切り替えた先の画面（発表者ツール画面、発表画面に映る画面、コメント画面など）が「！」や現在のスライドを受け取るときは、その画面が自分で `usePresentationConnection` につなぐ（[052](052-connect-websocket-with-hook-and-reconnect-with-backoff.md)）。1つのタブから発表への接続が2本になる。その画面は発表を引く API も自分で呼ぶので、開いたときに同じ API を2回呼ぶ
- 切れていることは、切り替えた先の画面が自分で WebSocket につなぐときはその画面が出し、つながないときは切り替える部分が `ConnectionLostNotice` で出す。参加リンクの発表中は、参加したかどうかをスタート画面が決めるので、切り替える部分は出さない。参加する前の入力の表示では、切れていることが出ない
- 表示用 URL はどの状態でも発表画面に映る画面を出すので、切り替える部分は WebSocket につながない

## 理由

- 存在しない発表の WebSocket のルートは 404 を返す（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。`usePresentationConnection` は切れるとつなぎ直し続けるので、接続からは発表が見つからないことを判断できない。発表を引く API は 404 と `presentation_not_found` で分かる
- 発表を引く API の応答の状態で先に画面を出すと、WebSocket がつながるのを待たずに画面が出る
- つないだあとに状態が変わっても、メッセージの状態で画面を選ぶので、開いたときの応答の状態に引きずられない
- 発表準備画面、振り返り画面、スタート画面の入力と待機の表示は、自分では WebSocket につながない。切り替える部分が出さないと、切れていることを出す画面がなくなる。仕様書の「通信が切れたとき」は、切れた画面が切れていることを出すと決めている
- 発表が見つかったあとにだけつなぐので、存在しない発表に対して、つなぎ直しを繰り返さない
- 切り替えた先の画面が自分でつなぐ形は、#63、#93、#113 の issue と [052](052-connect-websocket-with-hook-and-reconnect-with-backoff.md) のとおりである。切り替える部分が持つ接続を子の画面に渡す形にすると、`src/features/sync/` に接続を配る仕組みを足し、[052](052-connect-websocket-with-hook-and-reconnect-with-backoff.md) と3つの issue を書き換えることになる
- 2本の接続は、メッセージの届く順が揃わない。切り替える部分と子の画面が、一瞬だけ違う状態を出すことがある。次のメッセージで揃うので、受け入れた

## 検討したほかの案

### `snapshot` が届くまで画面を出さない

発表を引く API は発表の有無と画面に渡すデータにだけ使い、状態はメッセージだけで決める。[047](047-update-screens-only-from-websocket-messages.md) の書き方に一番近い。WebSocket がつながるまで画面が出ないので、採用しなかった。

### 切り替える部分の接続を1本にして、子の画面に配る

状態を持つ場所が1か所になり、2本の接続のずれが起きない。`src/features/sync/` に接続を配る Provider と hook を足し、[052](052-connect-websocket-with-hook-and-reconnect-with-backoff.md) と、#63、#93、#113 の issue を書き換える必要がある。変える範囲が広いので、採用しなかった。
