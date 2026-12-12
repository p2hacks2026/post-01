# 「！」のスライド番号は出した中で最大のスライド番号で確かめ、確かめたあとの終了には備えない

## 状態

置き換え済み（[137-put-current-slide-into-positionless-exclamations.md](137-put-current-slide-into-positionless-exclamations.md) を参照）

## 背景

聴取者は参加リンクの画面から `POST /api/join/:joinCode/exclamations` で「！」を送る。ルートは発表が発表中であることを確かめ、D1 の `exclamations` に保存し、つないでいる画面に配る。発表の状態と、発表者が出した中で最大のスライド番号（`maxShownSlide`）は Durable Object にあり、「！」は D1 に置く（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）。

次の3つを決める必要があった。

- 「！」のスライド番号の上限を、何で確かめるか
- 確かめてから保存するまでの間に発表が終了したとき、その「！」をどう扱うか
- 「！」をどの種類の接続に配るか

## 決めたこと

- 「！」はスライド番号が `maxShownSlide` 以下のときだけ受け付ける。超えるときは404と `slide_not_found` を返す（[041](041-return-api-errors-as-status-and-error-code.md)）
- スライドの枚数（`page_count`）は確かめない
- ルートは Durable Object の `getProgress` で状態と `maxShownSlide` を読んで確かめ、D1 に保存し、Durable Object の `broadcast` に配信を頼む。この順に行う
- 確かめてから保存するまでの間に発表が終了しても、その「！」は保存して配る
- 「！」は `exclamation_added` のメッセージで、`presenter`、`screen`、`join` のすべての接続に配る（[049](049-pass-connection-kind-in-header-and-keep-it-in-websocket-tags.md)）

## 理由

- 仕様書の「[状態と遷移](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=102-2)」と「[コメント画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=135-2)」では、聴取者の画面は発表者がまだ出していないスライドを出さない。「！」のスライド番号は、入力の枠を出したときのスライドの番号である。仕様どおりに動く画面は、`maxShownSlide` を超える番号を送らないと判断した
- `maxShownSlide` は、発表中かどうかを確かめるために呼ぶ `getProgress` の戻り値に入っている。確かめるために Durable Object の呼び出しも D1 の問い合わせも増えない
- スライドを切り替える操作（`switchSlide`）は、切り替える先がスライドの枚数以下であることを確かめてから `maxShownSlide` を書く（[データの置き場所と構造](../data.md) の「値を変える操作」）。そのため `maxShownSlide` はスライドの枚数を超えず、`maxShownSlide` で確かめればスライドの枚数を超える番号も受け付けないと判断した
- Durable Object の値を変えるメソッドは D1 を読み書きしない（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）。確かめることと D1 への保存を Durable Object の中で続けて行うことはできない。終了と重なる場面は終了の操作の直前に限られ、起きても終了の直前に送った「！」が残るだけだと判断した。重なる場面は試していない
- 仕様書の「[！](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=102-148)」では、「！」は発表者ツール画面、発表画面に映る画面、コメント画面に届く。`broadcast` は種類を渡さなければすべての接続に送る
- 発表中の発表に送った「！」が3種類の接続に届くことと、応答と同じ「！」が届くことを、テストで確かめた。`maxShownSlide` ちょうどの番号は受け付け、1つ超えた番号は404になることも、テストで確かめた

## 検討したほかの案

### スライドの枚数だけで確かめる

まだ出していないスライドの番号の「！」も保存され、振り返りや一覧に出る。仕様どおりの画面はそうした番号を送らないので、受け付けても受け付けなくても画面の動きは変わらない。保存される「！」を、聴取者の画面が出せるスライドに限るため、採用しなかった。

### `maxShownSlide` とスライドの枚数の両方で確かめる

スライドを切り替える操作の確認に頼らずに済む。`maxShownSlide` はスライドの枚数を超えないので、2つ目の確認は結果を変えない。採用しなかった。

### 確かめたあとの終了に備える

保存の前後で Durable Object の状態を読み直すか、「！」を Durable Object に保存する形である。読み直しても、読み直したあとに終了する場面は残る。Durable Object に保存すると、「！」を D1 に置く決定（[044](044-store-values-that-change-during-presentation-in-durable-object.md)）を変えることになる。起きても影響が小さいので、採用しなかった。
