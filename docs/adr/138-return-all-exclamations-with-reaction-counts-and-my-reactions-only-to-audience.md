# 「！」の一覧は全件をリアクションの件数と一緒に返し、本人が付けた種類は聴取者用の一覧にだけ入れる

## 状態

有効

## 背景

「！」の一覧の中身と時間の起点の求め方は、[113](113-return-all-exclamations-with-time-origin-renewed-on-resume.md) で決めていた。113 は、聴取者用のルートも発表者用のルートと同じ中身を返し、応答の型も分けないとしていた。

コメントにリアクションを付けられるようになった（[137](137-identify-audience-by-cookie-and-store-comment-reactions-in-d1.md)）。仕様書の「[コメント画面の改善｜仕様](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=1370-6751)」は、コメント欄に付いたリアクションの種類と件数を出し、自分が付けた種類を枠で囲むとしている。発表者ツール画面でも、コメントごとに種類ごとの件数を出す。画面は開いたときに一覧を取るので、一覧に件数と「本人が付けた種類」を入れる必要があった。「本人が付けた種類」は聴取者用の一覧にしかない値なので、113 の「応答の型も分けない」が変わる。113 を全体で置き換える。

## 決めたこと

- 一覧（`ExclamationList`）に `reactions` を足す。リアクションが1件以上付いたコメントごとに、「！」の ID と種類ごとの件数（`counts`）を入れる。0件の種類はキーを入れない
- 聴取者用のルートは、`ExclamationList` に `myReactions` を足した `AudienceExclamationList` を返す。`myReactions` には、一覧を取った本人が付けたコメントごとに、「！」の ID と付けた種類を入れる。種類は `shared/exclamation-kinds.ts` の定義の順に並べる
- 発表者用のルートは `ExclamationList` を返し、`myReactions` を入れない
- 件数は `Exclamation` に入れない。`exclamationWords` と同じく、一覧に別の配列で持つ
- `reactions` と `myReactions` の並び順は決めない

### 113 から書き写した決定

- 起点は、`timerStartedAt` が null でなければ `timerStartedAt`、null なら `startedAt` にする
- 一度も開始していない発表では、どちらも null なので、起点は null になる
- 準備に戻した発表では、準備中でも起点に値が入る
- 発表に戻す操作は `startedAt` を今に書き直し、`timerStartedAt` を null にする。発表に戻したあとの起点は発表に戻した時刻か、そのあとで経過時間を始めた時刻になる。発表に戻る前の「！」は、起点より前になる
- 終了した発表でも、同じ求め方で起点を返す
- 「！」は、準備に戻しても、発表に戻しても消さない。一覧には発表に戻る前の「！」も入る
- 「！」は送信時刻（`sent_at`）の古い順に並べる。送信時刻が同じ「！」どうしの順は決めない
- 聴取者用のルートも発表者用のルートと同じく、発表のすべての「！」を返す。発表の状態では絞らない
- 件数の上限とページ分けは付けない。全件を1回の応答で返す

## 理由

### 本人が付けた種類を聴取者用の一覧にだけ入れる

- 「本人」は参加リンクの画面にしかない。発表者用の一覧に `myReactions` を入れて常に空で返すと、発表者ツール画面と振り返り画面が読む型に、意味のない値が入る
- `AudienceExclamationList` は `ExclamationList` を広げた型なので、聴取者用の一覧を `ExclamationList` として読んでいる画面のコードは、変えずに型チェックが通った
- 一覧の件数と、聴取者用の一覧の `myReactions` に本人が付けた種類だけが入り、ほかの人が付けた種類が入らないことを、テストで確かめた。発表者用の一覧に件数が入り、`myReactions` が入らないことも、テストで確かめた

### 件数を `Exclamation` に入れない

- `exclamation_added` は `Exclamation` を配る。件数を `Exclamation` に入れると、送られた直後の「！」にも空の件数が付き、件数を更新するメッセージとの間で同じ値を2か所に持つことになる
- 言葉も同じ理由で、一覧に別の配列（`exclamationWords`）で持っている（[094](094-store-words-in-d1-and-deliver-them-only-to-presenter.md)）

### 113 から書き写した決定

- リアクションのほかは、113 の決定を変えていない。理由と確かめたことは [113](113-return-all-exclamations-with-time-origin-renewed-on-resume.md) の「理由」にある
- 113 の理由のうち、テストで確かめたものは、今回もそのテストが通ることを確かめた

## 検討したほかの案

### 1つの型のまま、発表者用の一覧では `myReactions` を空にする

113 の「応答の型も分けない」を残せる。発表者用の一覧に、使い道のない値が常に入るので、採用しなかった。

### 件数を `Exclamation` に入れる

コメントと件数を1つの値で扱える。`exclamation_added` で配る「！」にも件数が付くので、採用しなかった。

### 113 で検討した案

発表に戻る前の「！」を一覧から外す案、聴取者用のルートではユーザーネームを除いた型で返す案、件数の上限やページ分けを付ける案は、[113](113-return-all-exclamations-with-time-origin-renewed-on-resume.md) と [071](071-return-all-exclamations-with-time-origin-in-one-response.md) で比べて採用しなかった。今回は比べ直していない。
