# 「！」の一覧は状態で絞らずに全件を1回の応答で返し、時間の起点を一緒に返す

## 状態

置き換え済み（[110-return-all-exclamations-with-time-origin-renewed-on-resume.md](110-return-all-exclamations-with-time-origin-renewed-on-resume.md) を参照）

## 背景

「！」の一覧は `GET /api/presenter/:presenterToken/exclamations` と `GET /api/join/:joinCode/exclamations` で返す（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）。応答の型は `shared/exclamation.ts` の `ExclamationList` で、「！」の配列と、「！」の時間の表示に使う起点（`timeOrigin`）を持つ（[051](051-hold-elapsed-time-as-start-time-and-serve-it-on-its-own-route.md)）。「！」は D1 の `exclamations` に置き、起点を求めるのに使う時刻は Durable Object に置く（[067](067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)）。

2つのルートは、空の一覧と null の起点を仮に返していた。中身を入れる前に、次の3つを決める必要があった。

- 起点をどの値から求めるか。準備中の発表で何を返すか
- 聴取者用のルートで、どの「！」を返すか
- 件数の上限やページ分けを付けるか

## 決めたこと

- 起点は、`timerStartedAt` が null でなければ `timerStartedAt`、null なら `startedAt` にする。準備中の発表ではどちらも null なので、起点は null になる
- 終了した発表でも、同じ決め方で起点を返す
- 「！」は送信時刻（`sent_at`）の古い順に並べる。送信時刻が同じ「！」どうしの順は決めない
- 聴取者用のルートも、発表者用のルートと同じく、発表のすべての「！」を返す。発表の状態では絞らず、応答の型も分けない
- 件数の上限とページ分けは付けない。全件を1回の応答で返す

## 理由

- 仕様書の「[！](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=102-148)」の「時間の表示」は、発表者が経過時間を最後に始めた時点を起点にする。一度も始めなかった発表と、0:00に戻したまま終了した発表では、発表中になった時点を起点にする。`timerStartedAt` は0:00に戻すと null になり（[データの置き場所と構造](../data.md) の「値を変える操作」）、終了の操作は `timerStartedAt` を消さない。そのため、1つの式でどちらの場合も表せる
- 準備中は「！」を送れないので、一覧はいつも空になる。起点を使う場面もない
- 保存される「！」のスライド番号は、発表者が出した中で最大のスライド番号以下に限られる（[060](060-check-exclamation-slide-against-max-shown-slide.md)）。聴取者の画面が出せないスライドの「！」は、一覧に入らない
- 仕様書の「[コメント画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=135-2)」は、発表中も終了後も、ほかの聴取者の「！」を出す。`exclamation_added` は、ユーザーネームを含む「！」を聴取者の接続にも配っている（[060](060-check-exclamation-slide-against-max-shown-slide.md)）。一覧で同じ値を返しても、聴取者に新しく見えるものはない
- [044](044-store-values-that-change-during-presentation-in-durable-object.md) の見積もりの前提（200人が1人20件を送る）では、1つの発表の「！」は約4,000件になる。1件を200バイトとすると、応答は約0.8MBになる。D1 の1回の問い合わせの結果の上限は50MBである（[Limits](https://developers.cloudflare.com/d1/platform/limits/)）
- D1 の料金と1日の上限は、読んだ行の数で数える（[Pricing](https://developers.cloudflare.com/d1/platform/pricing/)）。画面はつなぎ直すたびに全件を取り直す。ページに分けても、全ページを読めば読む行の数は減らないと判断した。`ORDER BY` を使ったときの行の数え方はドキュメントに例がなく、確かめていない
- 起点が準備中では null、経過時間を始めていない発表中の発表では発表中になった時刻、経過時間を始めている発表中の発表と、その発表を終了の操作で終了したあとでは経過時間を始めた時刻になることを、テストで確かめた。ほかの発表の「！」が混ざらないこと、送信時刻の古い順に並ぶこと、聴取者用のルートでも終了した発表のすべての「！」が返ることも、テストで確かめた

## 検討したほかの案

### 聴取者用のルートでは、ユーザーネームを除いた型で返す

コメント画面はユーザーネームを出さない。`exclamation_added` で同じ値を配っているので、除いても隠せない。応答の型が2つに分かれるので、採用しなかった。

### 件数の上限やページ分けを付ける

1回の応答は小さくなる。画面はすべての「！」を使うので、続きを取る処理が画面ごとに要る。読む行の数も減らないので、採用しなかった。
