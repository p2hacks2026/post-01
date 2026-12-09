# 発表の途中で変わる値は Durable Object に保存し、準備で決まる値と「！」は D1 に保存する

## 状態

置き換え済み（[067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md](067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md) を参照）

## 背景

発表のデータは D1 に保存し、Durable Object は配信だけに使うと決めていた（[037](037-store-presentation-data-in-d1.md)）。発表の途中で変わる値も D1 に置き、同時に届いた操作の順は D1 への書き込みで決める形だった。配信したメッセージの順を画面がどう見分けるかは決めていなかった（[037](037-store-presentation-data-in-d1.md)）。

この形では値を変える操作のたびに、API のルートが D1 に値を書いてから Durable Object に配信を頼む。保存と配信は別々の呼び出しになる。Durable Object は、WebSocket をつないだ直後に送る今の状態を D1 から読むことになる。

API のルートを実装する前に、D1 に足す表と列を決める必要があった。そのときに、発表の途中で変わる値の置き場所を見直した。前提は次のとおりである。

- 発表の途中で変わる値は1つの発表の中でだけ読み書きする。発表をまたいで問い合わせる処理はない
- 発表者用 URL は複数の画面で開ける。同じ発表への操作が2つの画面からほぼ同時に届くことがある
- WebSocket は Hibernation API で書く（[021](021-send-operations-over-http-and-deliver-over-websocket.md)）。Hibernation のあとは、Durable Object のメモリの値が残らない（[Lifecycle of a Durable Object](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/)）
- Preview では、Durable Object が PR ごとに分かれ、D1 はすべての PR で共有する（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）

## 決めたこと

- 発表の途中で変わる値は発表ごとの Durable Object のストレージに保存する。D1 には保存しない
- 対象は、発表の状態、現在のスライド、発表者が出した中で最大のスライド番号、発表中になった時刻、経過時間を最後に数え始めた時刻の5つである
- 準備で決まる値（URL の文字列、元の PDF のファイル名、スライドの枚数、台本）と「！」は、D1 に保存する
- 値を変える操作では、ルートが Durable Object のメソッドを呼ぶ。メソッドは `await` を挟まずに、確かめる、保存する、配るを続けて行う
- 値を変えるメソッドの中では、D1 の問い合わせや `fetch` を待たない。確かめるのに要る D1 の値は、ルートが読んで引数で渡す
- Durable Object の中では SQL の表に1行を置き、5つの値を1つの JSON で持つ。キーと値の API は使わない
- 値をメモリだけに持たない。読むときはストレージから読む
- 値がまだ保存されていない発表は、準備中として扱う
- D1 のデータベースの名前とバインディングは変えない。本番用が `prex`、Preview 用が `prex-preview` で、バインディングの名前はどちらも `DB` である
- 配信したメッセージと HTTP の応答のどちらが新しいかを画面がどう見分けるかは、この ADR では決めない
- D1 に足す表と列の形は、[045](045-keep-scripts-as-json-column-and-exclamations-in-separate-table.md) で決める

## 理由

確かめるために、検証用の Worker を手元の workerd で動かした。この Worker の Durable Object は SQL の表の1行に JSON で値を持ち、RPC のメソッドで値を変えて WebSocket に配る。vitest 5.1.2、`@cloudflare/vitest-plugin` 1.10.4、互換日付2026-12-01で動かした。

### 保存と配信の順

- Cloudflare のドキュメントによると、SQLite のストレージの操作は同期で、イベントループを譲らずに続けて実行される（[Durable Object State](https://developers.cloudflare.com/durable-objects/api/state/)）。`await` を挟まない一連の書き込みは、まとめて保存される（[SQLite-backed Durable Object Storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)）
- 検証用の Worker に、スライドを切り替えるリクエストを同時に200件送った。WebSocket に届いた200件のメッセージの順は、Durable Object の中で保存した順と同じだった。最後に届いたメッセージの値と、保存されていた値も同じだった
- Durable Object のメソッドの中で D1 の問い合わせを待ち、同時に別のメソッドを呼んだ。50回のうち50回、待っているあいだに別のメソッドが実行された。値を D1 に置いたまま Durable Object の中で順を決めるには、待ち行列を書く必要があると判断した。つないだ直後の状態を Durable Object が D1 から読む形では、読んでいるあいだにほかの配信が割り込むと判断した
- 値を D1 に書いてから Durable Object に配信を頼む形でも、同時に20件と200件のリクエストを送った。保存された値と最後に届いたメッセージの値の食い違いは、30回のうち1回も起きなかった。手元では、すべての呼び出しが1つの workerd の中で動く。本番では確かめていない
- 別々の Worker の呼び出しから同じ Durable Object に送ったリクエストが送った順に届くかどうかは、読んだページに書かれていなかった（[Rules of Durable Objects](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/)、[Durable Object State](https://developers.cloudflare.com/durable-objects/api/state/)）
- 値を変える場所と配る場所を同じにすれば、D1 に番号の列を足して画面が古いメッセージを捨てる仕組みがなくても、配信どうしの順がそろうと判断した

### Hibernation と値の残り方

- 検証用の Worker で、テスト用の `evictDurableObject` を使って Durable Object を追い出した。そのあとの呼び出しでコンストラクターが実行し直され、表の値は残っていた。つないだままの WebSocket は1本残り、追い出したあとに値を変えるとメッセージが届いた
- Durable Object のストレージに期限があるとは、読んだページに書かれていなかった。過去30日の任意の時点に戻す機能がある（[SQLite-backed Durable Object Storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)）

### 保存の形

- キーと値の API で保存した値を SQL で読もうとすると、`access to _cf_KV.key is prohibited` というエラーになった。ダッシュボードの Data Studio が読み書きできるのも、SQL API で保存したデータだけである（[Data Studio](https://developers.cloudflare.com/durable-objects/observability/data-studio/)）。Data Studio は試していない
- SQL の表に置いた値はテストの `runInDurableObject` の中で SQL を実行して読めた。手元の開発サーバーが作った Durable Object の SQLite のファイルは `sqlite3` で開けた
- Durable Object の SQLite に表を置くと、表の定義を変えるときに、Durable Object ごとに適用する仕組みが要る（[037](037-store-presentation-data-in-d1.md)）。値を1つの JSON で持てば、キーを足すときに表の定義を変えずに済むと判断した

### D1 に残すもの

- URL の文字列から発表を引く問い合わせと、文字列がほかの発表と重ならないことの確認は、発表をまたぐ（[037](037-store-presentation-data-in-d1.md)）。発表の途中で変わる5つの値には、発表をまたぐ問い合わせがない
- 台本と「！」は、発表中に Durable Object が順を決める必要のない値である。D1 に残せば、表の定義は D1 のマイグレーションの流れ（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）で変えられる

### 上限と Preview

- Workers の無料プランで使えるのは、ストレージが SQLite の Durable Objects だけである。1日の上限は、リクエストが10万回、行の書き込みが10万行である。RPC のメソッドの呼び出しは、1回がリクエスト1回に数えられる。送る WebSocket のメッセージには課金がない（[Pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)）
- 発表の途中で変わる値を読む操作は、D1 を読むだけでは済まず、Durable Object の呼び出しが1回増える。200人が参加し（[034](034-deliver-slides-as-per-page-webp-images.md)）、1人あたり「！」を20件送るとすると、Durable Object の呼び出しは約8,600回になる。発表を引く、WebSocket でつなぐ、「！」の一覧を取るで1人3回、「！」1件で2回と数えた。20件は見積もりのために置いた値である
- Preview では、Durable Object の名前空間とストレージが Preview ごとに作られ、Preview が消されると消える（[Resources and isolation](https://developers.cloudflare.com/workers/previews/resources/)）。ある PR の Preview で開始した発表は、別の PR の Preview では準備中として扱われると判断した。試してはいない

## 検討したほかの案

### 発表の途中で変わる値も D1 に置き、メッセージに番号を付ける

[037](037-store-presentation-data-in-d1.md) の形のまま、D1 に番号の列を足す案である。値を変える `UPDATE` のたびに番号を増やし、画面は持っている番号以下のメッセージを捨てる。この案では、発表のデータを D1 だけで読めて、Preview でもすべての PR が同じ値を読む。画面の側に古いメッセージを捨てる処理が要ることと、つないだ直後の状態を Durable Object が D1 から読むあいだにほかの配信が割り込むことから、採用しなかった。

### Durable Object が順を決めて、D1 に書く

値を変える操作を Durable Object のメソッドで受け、1件ずつ D1 に書いてから配る案である。値は D1 に残る。Durable Object の中で D1 を待つとほかの呼び出しが割り込んだので、待ち行列を書く必要がある。採用しなかった。

### キーと値の API で保存する

表を作らずに済む。保存した値を SQL と Data Studio で読めないので、採用しなかった。

### 型のある列で保存する

値ごとに列を分ければ、SQL で読んだときに値が列ごとに見える。値を足すときに、Durable Object ごとに表の定義を変える仕組みが要るので、採用しなかった。
