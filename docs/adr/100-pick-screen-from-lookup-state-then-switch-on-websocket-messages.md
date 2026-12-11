# 開いたときの画面は発表を引く API の応答の状態で選び、WebSocket のメッセージが届いたあとはその状態で切り替える

## 状態

有効

## 背景

発表者用 URL、表示用 URL、参加リンクは、発表の状態で出す画面が変わる。決まりは仕様書の「[状態と遷移](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=102-2)」の「状態ごとに開く画面」にある。開いている画面は、状態が変わると読み込み直さなくても切り替わる。発表が見つからない URL では「発表が見つかりません」と出す。画面は発表の状態を WebSocket で届いたメッセージだけで変える（[047](047-update-screens-only-from-websocket-messages.md)）。

開いたときの画面の選び方は、どの部分が WebSocket につなぐかと一緒に [057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md) で決めていた。参加リンクでは、発表を引く API の応答を待たずにつなぐことにしたので（[101](101-connect-join-switch-before-lookup-and-share-one-websocket-with-child-screens.md)）、057 を置き換え、画面の選び方をこの ADR に、つなぎ方を 100 に分ける。画面の選び方は 057 から変えていない。

## 決めたこと

- 状態で画面を切り替える部分は `src/screens/presentation-switch/` に置く。ルートは URL から読んだ文字列をこの部分に props で渡す
- 開いたときは、発表を引く API（`GET /api/presenter/:presenterToken`、`GET /api/join/:joinCode`、`GET /api/screen/:joinCode`）を呼ぶ。404 なら「発表が見つかりません」を出す
- 発表が見つかったら、応答の状態で画面を選んで出す
- `snapshot` か `state_changed` が届いたら、それ以降はメッセージの状態だけで画面を選ぶ。発表を引く API の応答の状態には戻らない
- 応答が届く前にメッセージが届いたときも、応答が届いたあとはメッセージの状態で画面を選ぶ

## 理由

- 存在しない発表の WebSocket のルートは 404 を返す（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。`usePresentationConnection` は切れるとつなぎ直し続けるので、接続からは発表が見つからないことを判断できない。発表を引く API は 404 と `presentation_not_found` で分かる
- 発表を引く API の応答の状態で先に画面を出すと、WebSocket がつながるのを待たずに画面が出る
- つないだあとに状態が変わっても、メッセージの状態で画面を選ぶので、開いたときの応答の状態に引きずられない

## 検討したほかの案

### `snapshot` が届くまで画面を出さない

発表を引く API は発表の有無と画面に渡すデータにだけ使い、状態はメッセージだけで決める。[047](047-update-screens-only-from-websocket-messages.md) の書き方に一番近い。WebSocket がつながるまで画面が出ないので、採用しなかった。
