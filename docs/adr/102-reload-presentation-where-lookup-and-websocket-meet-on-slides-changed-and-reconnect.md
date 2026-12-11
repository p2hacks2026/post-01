# 発表を引き、WebSocket のメッセージも受けて、スライドを出す画面に発表を渡す部分は、`slides_changed` が届いたときとつなぎ直したときに、発表を引く hook の `reload` を呼ぶ

## 状態

置き換え済み（[104-reload-join-presentation-on-every-websocket-open-and-slides-changed.md](104-reload-join-presentation-on-every-websocket-open-and-slides-changed.md) を参照）

## 背景

PDF の入れ直しを完了すると、`slides_changed` が3種類すべての接続に届く（[083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。メッセージにほかのキーはない。画像の URL には PDF を取り込むたびに作るバージョンが入るので（[081](081-put-slides-version-in-r2-keys-and-image-urls.md)）、新しい画像を出すには、発表を引くルートを呼び直す必要がある。

画面は開いたときに `usePresentationLookup` で発表を引き、状態と現在のスライドは WebSocket のメッセージで変える（[047](047-update-screens-only-from-websocket-messages.md)）。引き直す処理と、どの画面がいつ引き直すかは [098](098-reload-presentation-with-lookup-hook-on-slides-changed-and-reconnect.md) で決めていた。そこでは、発表画面に映る画面と発表中のコメント画面が、それぞれ自分で引いた発表を引き直していた。

参加リンクでは、切り替える部分が発表を引き、その接続を発表中のコメント画面に配り、コメント画面は発表を引き直さなくなった（[101](101-connect-join-switch-before-lookup-and-share-one-websocket-with-child-screens.md)）。コメント画面が出す画像は、切り替える部分が引いた発表のものになる。準備中にスタート画面で待っている間に PDF を入れ直すと、コメント画面が表示されたときに引き直さないので、古い画像が出る。

入れ直しを受け付けるのは準備中だけである。一方、開始のルートは入れ直しの途中かどうかを確かめず、完了のルートは状態を確かめない（[083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。そのため、`slides_changed` は発表中にも届くことがある。つなぎ直したあとの `snapshot` からは、入れ直したことが分からない。

## 決めたこと

- `usePresentationLookup` は戻り値に `reload` を含める
- `reload` で引き直している間は、前の値を返し続ける。`status` は `found` のまま変えない
- 引き直しが重なったときは、あとから始めた引き直しの応答だけを使う
- 見つかったあとの引き直しで、見つからないときと失敗したときは、前の値のままにする。画面には何も出さない
- 引き直しで前の値に残すのは、同じ key で引いた値だけにする。key が変わったあとの応答は、初めて引いたときと同じに扱う
- 応答を受けたときに次の値を決める処理は、`src/screens/presentation-switch/presentation-lookup.ts` の `lookupAfterLoad` に置く
- 発表を引き、WebSocket のメッセージも受けて、スライドを出す画面に発表を渡す部分は、`slides_changed` が届いたときと、つなぎ直したときに `reload` を呼ぶ。最初につないだときは呼ばない
- いま当てはまるのは、発表画面に映る画面と、参加リンクの切り替える部分（`JoinSwitch`）である。参加リンクの切り替える部分は出している画面にかかわらず引き直す
- 引き直した応答から使うのは、スライドのように準備で決まる値だけにする。状態と現在のスライドは、これまでどおりメッセージだけで変える

## 理由

- 引き直す間の値、応答の順、失敗の扱いを hook の1か所に置くと、画面は「いつ引き直すか」だけを決めればよい
- 引き直す間に `loading` に戻すと、出している画面が `LookupFallback` に替わり、WebSocket の接続と表示中の「！」が消える
- 前のバージョンの画像は消さないので（[083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）、引き直しに失敗しても前の画像を出し続けられる
- 引き直すのは、発表を引いた値を持っている部分にする。参加リンクでは切り替える部分が引いた発表をコメント画面に渡すので、切り替える部分が引き直せば、コメント画面にも新しい画像が渡る
- 参加リンクの切り替える部分はスタート画面で待っている間も引き直す。入れ直しを受け付けるのは準備中だけなので、準備中に届いた `slides_changed` で引き直さないと、発表中になってコメント画面を出したときに古い画像が出る
- つなぎ直したときにも引き直すのは、切れている間に届いた `slides_changed` を受け取れず、`snapshot` からは入れ直したことが分からないためである
- `lookupAfterLoad` の分岐はテストで確かめた
- あとから始めた引き直しの応答だけを使うことは、effect の後始末で前の応答を捨てる作りで決まる。コードを読んで判断しただけで、テストでも手元でも確かめていない

## 検討したほかの案

### 画面ごとに引き直す

画面が `slides` を state で持ち、自分で引き直す。hook は変えずに済む。引き直す間の表示、応答の順、失敗の扱いを、引き直す画面ごとに書くことになるので、採用しなかった。

### 参加リンクでは、発表中のコメント画面が `reload` を呼ぶ

[098](098-reload-presentation-with-lookup-hook-on-slides-changed-and-reconnect.md) と同じく、スライドを出す画面が引き直す。準備中に届いた `slides_changed` は、まだ表示されていないコメント画面では受け取れず、古い画像が出るので、採用しなかった。

### WebSocket への接続と引き直しをまとめた hook を作る

`slides_changed` とつなぎ直しで自動で引き直すので、画面に書く量は最も少なくなる。画面ごとに `onOpen` と `onMessage` を決める形（[052](052-connect-websocket-with-hook-and-reconnect-with-backoff.md)）を変え、すべての画面のつなぐ部分を作り直すことになるので、採用しなかった。
