# Durable Object の値を変えるメソッドは操作ごとに1つ置き、同期で確かめる、保存する、配るを行って結果を値で返す

## 状態

有効

## 背景

発表の途中で変わる値は、発表ごとの Durable Object に保存する。値を変える操作では、ルートが Durable Object のメソッドを呼び、メソッドは `await` を挟まずに、確かめる、保存する、配るを続けて行う（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）。

値を変える操作は、開始、終了、スライドの切り替え、経過時間を始める、経過時間を0:00に戻す、の5つある。操作ごとのメソッドを、別々の Issue で同じファイルに足していくので、メソッドの形をそろえる必要があった。決めることは、メソッドの分け方、失敗を呼び出し元のルートに伝える方法、保存の書き方である。

## 決めたこと

- 値を変えるメソッドは、操作ごとに1つ置く。開始は `start()`、終了は `end()` である
- メソッドは同期で書き、`async` にしない。中で `await` を使わない
- メソッドは `getProgress` で今の値を読み、確かめ、保存し、`broadcast` で配る
- 確かめるのに要る D1 の値は、ルートが読んで引数で渡す
- 結果は `worker/durable-objects/presentation.ts` の `ChangeResult` 型の値で返す。例外は投げない

```ts
type ChangeResult<E extends ApiErrorCode> =
  | { ok: true; progress: PresentationProgress }
  | { ok: false; error: E };
```

- 成功のときは、変えたあとの状態と現在のスライドを `progress` に入れる
- 失敗のときは、[041](041-return-api-errors-as-status-and-error-code.md) のコードを `error` に入れる。ルートは、コードをステータスコードに変えて返す
- 受け付けなかった操作では、保存も配信もしない
- 保存は private のメソッド `saveProgress` だけで行う。`saveProgress` は、表 `progress` の1行を UPSERT で書き換える

## 理由

- Cloudflare のドキュメントによると、SQLite のストレージの操作は同期で、イベントループを譲らない（[Durable Object State](https://developers.cloudflare.com/durable-objects/api/state/)）。`await` を挟まない一連の書き込みは、まとめて確定する（[SQLite-backed Durable Object Storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)）。メソッドを同期で書けば、読む、確かめる、保存する、配るの間に、ほかの呼び出しが割り込まない
- Cloudflare のドキュメントには、`sql.exec` で書いたあとに返した応答は、書き込みが終わるまで output gate に止められる、という例がある（[Rules of Durable Objects](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/)）。ルートが応答を返すのは、保存が確定してからになる
- 操作ごとに引数と失敗のコードが違う。スライドの切り替えでは、スライドの枚数を引数に取り、`slide_not_found` も返す。操作ごとにメソッドを分ければ、引数と失敗のコードを型で書ける
- 失敗を値で返せば、呼び出し元は返りうるコードを型で知れる。ルートは `ok` を見て、409や404に分けられる
- 成功のときに返す型を1つにすれば、操作ごとに型を作らずに済む
- 保存を1か所にまとめれば、表と JSON の形を扱うコードが `getProgress` と `saveProgress` の2つで済む
- 開始と終了で、受け付けない遷移を試すテストを書いた。保存した値が変わらないこと、`invalid_state` を返すこと、メッセージが配られないことを確かめた

## 検討したほかの案

### 操作の名前を引数に取るメソッドを1つ置く

メソッドが1つで済む。操作ごとに引数と失敗のコードが違うので、引数の型が操作の数だけ分かれ、ルートが受け取る型も広くなると判断した。試してはいない。採用しなかった。

### 失敗を例外で伝える

成功のときの戻り値が単純になる。呼び出し元は、どの失敗が起きうるかを型で知れない。ルートは、例外の中身を見てステータスコードを選ぶことになると判断した。試してはいない。採用しなかった。
