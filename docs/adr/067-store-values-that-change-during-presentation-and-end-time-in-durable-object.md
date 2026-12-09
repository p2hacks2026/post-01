# 発表の途中で変わる値と終了した時刻は Durable Object に保存し、準備で決まる値と「！」は D1 に保存する

## 状態

有効

## 背景

発表の途中で変わる値は Durable Object に保存し、準備で決まる値と「！」は D1 に保存すると決めていた（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）。Durable Object に保存する値は、発表の状態、現在のスライド、発表者が出した中で最大のスライド番号、発表中になった時刻、経過時間を最後に数え始めた時刻の5つだった。

仕様書の「[振り返り画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-2)」と「[HTML 出力](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-40)」は、日付と、発表の開始と終了の時間を出す。開始の時刻は発表中になった時刻として保存している。終了した時刻はどこにも保存していなかった。終了した時刻を置く場所を決め、044 の決定を決め直す必要があった。

前提は次のとおりである。

- 発表を終了する操作では、ルートが Durable Object のメソッド `end()` を呼ぶ。メソッドは同期で、確かめる、保存する、配るを続けて行う（[061](061-change-durable-object-values-with-one-sync-method-per-operation.md)）
- 値を変えるメソッドの中では、D1 の問い合わせを待たない（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）
- 終了した発表を再開する操作はない。終了した発表への終了は断る（[062](062-reject-repeated-start-and-end-with-invalid-state.md)）

## 決めたこと

- 発表の途中で変わる値は発表ごとの Durable Object のストレージに保存する。D1 には保存しない
- 対象は、発表の状態、現在のスライド、発表者が出した中で最大のスライド番号、発表中になった時刻、経過時間を最後に数え始めた時刻、終了した時刻の6つである
- 終了した時刻は、発表を終了するメソッド `end()` が、状態と一緒に保存する
- 準備で決まる値（URL の文字列、元の PDF のファイル名、スライドの枚数、台本）と「！」は、D1 に保存する
- 値を変える操作では、ルートが Durable Object のメソッドを呼ぶ。メソッドは `await` を挟まずに、確かめる、保存する、配るを続けて行う
- 値を変えるメソッドの中では、D1 の問い合わせや `fetch` を待たない。確かめるのに要る D1 の値は、ルートが読んで引数で渡す
- Durable Object の中では SQL の表に1行を置き、6つの値を1つの JSON で持つ。キーと値の API は使わない
- 値をメモリだけに持たない。読むときはストレージから読む
- 値がまだ保存されていない発表は、準備中として扱う
- D1 のデータベースの名前とバインディングは変えない。本番用が `prex`、Preview 用が `prex-preview` で、バインディングの名前はどちらも `DB` である
- 配信したメッセージと HTTP の応答のどちらが新しいかを画面がどう見分けるかは、[047](047-update-screens-only-from-websocket-messages.md) で決める
- D1 に置く表と列の形は、[056](056-require-pdf-filename-and-page-count-in-presentations.md) で決める

## 理由

### 終了した時刻の置き場所

- 終了した時刻が決まるのは、状態を終了にするときだけである。状態と同じ JSON に置けば、`end()` の中の1回の保存で、状態と終了した時刻が一緒に書かれる
- 終了した時刻を D1 に置くと、`end()` の中で D1 を待つか、ルートが Durable Object を呼んだあとに D1 にも書くことになる。前者は値を変えるメソッドの中で D1 を待たない決定に反する。後者は2か所への書き込みの間に失敗すると、終了したのに時刻がない発表ができると判断した。試してはいない
- `end()` が終了した時刻を書くこと、断った `end()` では書かないことを、テストで確かめた
- 保存した JSON に足りないキーは、`getProgress` がコードの既定値で補う。終了した時刻のキーがない JSON を読むと null になることを、テストで確かめた。表の定義は変えずに済んだ

### 044 から変えていない決定

保存と配信の順、Hibernation のあとの値の残り方、保存の形、D1 に残すもの、上限と Preview について確かめたことは、[044](044-store-values-that-change-during-presentation-in-durable-object.md) の「理由」にある。今回は確かめ直していない。

## 検討したほかの案

### D1 の `presentations` に終了した時刻の列を足す

D1 を読むだけで、終了した時刻がわかる。`end()` の中で D1 を待つか、ルートが2か所に書くことになるので、採用しなかった。

### 044 で比べた案

発表の途中で変わる値も D1 に置く案、Durable Object が順を決めて D1 に書く案、キーと値の API で保存する案、型のある列で保存する案は、[044](044-store-values-that-change-during-presentation-in-durable-object.md) で比べて採用しなかった。今回は比べ直していない。
