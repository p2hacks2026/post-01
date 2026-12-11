# スライドを出して WebSocket につなぐ画面は、`slides_changed` が届いたときとつなぎ直したときに、発表を引く hook の `reload` を呼ぶ

## 状態

置き換え済み（[101-reload-presentation-where-lookup-and-websocket-meet-on-slides-changed-and-reconnect.md](101-reload-presentation-where-lookup-and-websocket-meet-on-slides-changed-and-reconnect.md) を参照）

## 背景

PDF の入れ直しを完了すると、`slides_changed` が3種類すべての接続に届く（[083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。メッセージにほかのキーはない。画像の URL には PDF を取り込むたびに作るバージョンが入るので（[081](081-put-slides-version-in-r2-keys-and-image-urls.md)）、新しい画像を出すには、発表を引くルートを呼び直す必要がある。

画面は開いたときに `usePresentationLookup` で発表を1回だけ引き、状態と現在のスライドは WebSocket のメッセージで変える（[047](047-update-screens-only-from-websocket-messages.md)、[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md)）。発表を引き直す仕組みはなかった。

入れ直しを受け付けるのは準備中だけである。一方、開始のルートは入れ直しの途中かどうかを確かめず、完了のルートは状態を確かめない（[083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。そのため、`slides_changed` は発表中にも届くことがある。つなぎ直したあとの `snapshot` からは、入れ直したことが分からない。

決める必要があったのは次の3つである。

- 引き直す処理をどこに置くか
- どの画面がいつ引き直すか
- 引き直しに失敗したときと、応答が前後したときの扱い

## 決めたこと

- `usePresentationLookup` に `reload` を足し、戻り値に含める
- `reload` で引き直している間は、前の値を返し続ける。`status` は `found` のまま変えない
- 引き直しが重なったときは、あとから始めた引き直しの応答だけを使う
- 見つかったあとの引き直しで、見つからないときと失敗したときは、前の値のままにする。画面には何も出さない
- 引き直しで前の値に残すのは、同じ key で引いた値だけにする。key が変わったあとの応答は、初めて引いたときと同じに扱う
- 応答を受けたときに次の値を決める処理は、`src/screens/presentation-switch/presentation-lookup.ts` の `lookupAfterLoad` に置く
- スライドを出して WebSocket につなぐ画面は、`slides_changed` が届いたときと、つなぎ直したときに `reload` を呼ぶ。最初につないだときは呼ばない
- いま当てはまるのは、発表画面に映る画面と、発表中のコメント画面である
- 引き直した応答から使うのは、スライドのように準備で決まる値だけにする。状態と現在のスライドは、これまでどおりメッセージだけで変える

## 理由

- 引き直す間の値、応答の順、失敗の扱いを hook の1か所に置くと、画面は「いつ引き直すか」だけを決めればよい。あとから引き直す画面（入れ直しを完了したあとの発表準備画面など）も、`reload` を呼ぶだけで同じ扱いになる
- 引き直す間に `loading` に戻すと、出している画面が `LookupFallback` に替わり、WebSocket の接続と表示中の「！」が消える
- 戻り値に `reload` が足されるだけなので、いまの呼び出し元は変えずに済む
- 前のバージョンの画像は消さないので（[083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）、引き直しに失敗しても前の画像を出し続けられる
- 発表中のコメント画面はふつうの流れでは発表中になってから表示され、そのときに発表を引くので、引き直しは要らない。入れ直しの途中で開始した場合とつなぎ直した場合にも古い画像のままにならないよう、ほかの画面と同じ決まりにした
- つなぎ直したときにも引き直すのは、切れている間に届いた `slides_changed` を受け取れず、`snapshot` からは入れ直したことが分からないためである
- `lookupAfterLoad` の分岐はテストで確かめた
- あとから始めた引き直しの応答だけを使うことは、effect の後始末で前の応答を捨てる作りで決まる。コードを読んで判断しただけで、テストでも手元でも確かめていない
- 手元の開発サーバーで、次のことを確かめた
  - 準備中に入れ直すと、発表画面に映る画面は、読み込み直さずに新しいバージョンの画像の URL を使う。画面の要素も作り直されない
  - 入れ直しの途中で開始し、そのあと完了すると、発表画面に映る画面と発表中のコメント画面が新しいバージョンの画像に替わる
  - 画面の WebSocket を閉じた直後に完了すると、つなぎ直したあとに、2つの画面が新しいバージョンの画像に替わる

## 検討したほかの案

### 画面ごとに引き直す

画面が `slides` を state で持ち、自分で引き直す。hook は変えずに済む。引き直す間の表示、応答の順、失敗の扱いを、引き直す画面ごとに書くことになるので、採用しなかった。

### WebSocket への接続と引き直しをまとめた hook を作る

`slides_changed` とつなぎ直しで自動で引き直すので、画面に書く量は最も少なくなる。画面ごとに `onOpen` と `onMessage` を決める形（[052](052-connect-websocket-with-hook-and-reconnect-with-backoff.md)、[057](057-pick-screen-from-lookup-state-then-switch-on-websocket-messages.md)）を変え、すべての画面のつなぐ部分を作り直すことになるので、採用しなかった。
