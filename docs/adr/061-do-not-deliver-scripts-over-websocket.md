# 台本は保存しても WebSocket で配らない

## 状態

有効

## 背景

発表者は発表準備画面で、スライドごとに台本を書く。画面は `PUT /api/presenter/:presenterToken/scripts/:slideNumber` で、スライド1枚の台本を保存する。台本は D1 の `presentations` の `scripts` に保存し（[056](056-require-pdf-filename-and-page-count-in-presentations.md)）、発表者用 URL で発表を引いたときにだけ返す。

値を変える操作のあとで、Durable Object は発表の状態や現在のスライドを配る（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）。画面はそれらの値を WebSocket で届いたメッセージだけで変える（[047](047-update-screens-only-from-websocket-messages.md)）。

発表者用 URL を複数の画面で開いているときに、片方で保存した台本をもう片方へ WebSocket で配るかを決める必要があった。

## 決めたこと

- 台本を保存しても、WebSocket ではどの画面にも配らない
- 台本のメッセージの型は `shared/messages.ts` に足さない

## 理由

- 仕様書の発表準備画面の md には、複数の画面で開いたときに台本をそろえる記述がない
- 発表準備画面は自分では WebSocket につながない（[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md)）。台本を配っても、受け取って入力欄に出す画面がない
- 配るなら、`shared/messages.ts` に型が増え、受け取る処理がフロントエンドに要る。台本は発表者だけが見るので、送る先を `presenter` の接続に絞る必要もある
- 配らないと、ほかの画面は古い台本を出したままになる。その画面で同じスライドの台本を書くと、先に保存した台本を上書きする。同じ発表の台本を複数の画面で書く場面はまれだと判断し、受け入れた

## 検討したほかの案

### 台本を `presenter` の接続にだけ配る

ほかの画面にも保存した台本がすぐに出る。メッセージの型と、受け取って入力欄に出す処理が増える。入力している途中のスライドに台本が届いたときに、入力中の台本と届いた台本のどちらを残すかも決める必要がある。採用しなかった。
