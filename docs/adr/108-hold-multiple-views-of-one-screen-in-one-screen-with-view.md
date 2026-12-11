# 1つの画面に複数の表示があるときは、1つの Screen に `view` で持たせる

## 状態

有効

## 背景

1つの画面に状態ごとの表示があるときの持ち方は [103](103-hold-per-state-views-of-one-screen-in-one-screen-with-view.md) で決めていた。103 は、最初に当てはめる例を、コメント画面の発表中の表示と閲覧専用の表示にしていた。

仕様書の[振り返り画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=148-2)に、発表者用 URL で開く発表者用の表示と、終了した発表の参加リンクで開く聴取者用の表示が加わった。コメント画面の閲覧専用の表示はなくなった（#231）。振り返り画面の2つの表示は、状態ではなく、開く URL で分かれる。部品と動きは同じで、聴取者用の表示に HTML 出力ボタンを置かないことだけが違う。103 の例と、範囲を状態ごとの表示とした所が変わるので、103 を全体で置き換える。

103 を書いたときの背景は次のとおりである。

1つの画面に状態ごとの表示があるときの持ち方は [088](088-hold-per-state-views-of-one-screen-in-one-screen-with-view.md) で決めていた。088 は、`CommentScreenContainer` が発表中は自分で WebSocket につなぐとしていた。参加リンクでは、状態で画面を切り替える部分が持つ1本の接続を発表中のコメント画面に配ることにしたので（[101](101-connect-join-switch-before-lookup-and-share-one-websocket-with-child-screens.md)）、この1行が変わる。088 を全体で置き換える。

088 を書いたときの背景は次のとおりである。

仕様書の[コメント画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=135-2)は、発表中に「！」を置く表示と、発表が終了したあとに見返す閲覧専用の表示を、1つの画面として定めている。2つの表示は、スライドの枠と大きさ、スライド上の「！」、吹き出しの出し方が同じで、下に置く部品（種類のバーか、前後のボタンか）と、入力の枠の有無が違う。サーバーからの取り方も違い、発表中は WebSocket につなぎ、閲覧専用はつながない。

画面のファイルは `<画面名>Screen` と `<画面名>ScreenContainer` に分け、`<画面名>` は Figma の画面の名前とそろえる（[014](014-name-screen-files-screen-and-screen-container.md)）。複数の画面で使う画面の枠は `src/components/` に置く（[075](075-put-layout-shared-by-screens-in-components.md)）。1つの画面の中に状態ごとの表示があるときの持ち方は、決めていなかった。スタート画面は、入力と待機の2つの表示を `StartScreen` の props の `view` で分けていた。

## 決めたこと

- 1つの画面に複数の表示があるときは、1つの `<画面名>Screen` に持たせる。表示は、状態で分かれても、開く URL で分かれてもよい。props は `view` で判別できる union にし、表示ごとに要る props だけを持たせる
- `<画面名>ScreenContainer` も1つにする。どの表示を出すかを呼び出し側（状態で画面を切り替える部分など）が決めるときは、props を `view` で分ける。サーバーからの取り方が表示ごとに違うときは、表示ごとのコンポーネントを同じファイルの中に分ける
- 表示の間で共通の部分は、`src/screens/<画面名>/` に切り出す。その画面だけで使うので、`src/components/` には置かない
- stories は `<画面名>Screen.stories.tsx` に、すべての表示の分を書く
- 振り返り画面に当てはめる。発表者用と聴取者用の表示を `ReviewScreen` の `view`（`presenter` と `audience`）で分け、HTML 出力ボタンは `presenter` だけに出す。`ReviewScreenContainer` も `view` で分け、発表者用 URL の切り替える部分は `presenterToken` を、参加リンクの切り替える部分は `joinCode` を渡す。同じファイルの中で `PresenterReview` と `AudienceReview` に分け、HTML 出力は `PresenterReview` だけが持つ。2つの取り方の違いは呼ぶ API だけなので、応答から振り返りのデータを作る処理と、言葉が出そろったあとの取り直しは共通にする
- 発表準備画面の `view`（`before-import` と `prepared`）も、この決まりに当たる
- コメント画面は表示が発表中の1つだけになったので、`view` を持たない。103 で切り出した `CommentSlideStage` と `useExclamationBubbles` は、コメント画面の部品として残す

スタート画面のつなぐ部分は、発表の状態を受け取り、参加の記録と合わせて自分で表示を選ぶ。表示を選ぶのがつなぐ部分自身なので、props を `view` で分ける決まりには当たらない。

## 理由

- コードの画面の数と名前が、仕様書と Figma の画面とそろう。仕様書は振り返り画面を、2つの表示を持つ1つの画面として定めている。[014](014-name-screen-files-screen-and-screen-container.md) の名前の決め方のままで済む
- 表示が状態で分かれるか、開く URL で分かれるかは、持ち方を変える理由にならない。どちらも、1つの画面の中で一部の部品と props だけが違う
- スタート画面と発表準備画面の `view` と同じ形になる
- 2つの表示で同じ決まりは、共通の部分の1か所を直せば両方に効く。振り返り画面では、一覧、スライドのまとまり、「！」の個数、ワードクラウドが共通である
- props を union にすると、聴取者用の表示に HTML 出力のハンドラーを渡すような、ありえない組み合わせを型で防げる。発表者用の表示だけに置くボタンを足すときも、`presenter` の側に props を足せば済む
- 088 で、コメント画面の共通の部分を切り出す前と後で、発表中の表示の stories 8つの画面写真がバイト単位で一致することを確かめた

## 検討したほかの案

### 聴取者用を別の画面にする

`AudienceReviewScreen` を作り、共通の部分は [075](075-put-layout-shared-by-screens-in-components.md) にしたがって `src/components/` に置く案である。仕様書では1つの画面が、コードでは2つの画面になり、名前も Figma とずれるので、採用しなかった。103 で閲覧専用のコメント画面について比べたときと同じである。

### 1つの props に、どちらの表示でも使わない props を省ける形で並べる

`exportHtmlStatus` や `onExportHtml` を省ける props にする案である。どちらの表示かを props の有無で決めることになり、ありえない組み合わせを型で防げないので、採用しなかった。

### 上の行のボタンを外から差し込む

`ReviewScreen` に `ReactNode` の props を足し、つなぐ部分が HTML 出力ボタンを作って渡す案である。どちらの表示かが、渡したかどうかで決まる。ボタンの見た目と動きが `ReviewScreen` の外に出て、stories でもボタンを組み立て直すことになるので、採用しなかった。

### 範囲を状態ごとの表示のままにし、例を発表準備画面に替える

振り返り画面の分け方は、別の ADR に書くことになる。中身はこの ADR と同じ決まりになるので、採用しなかった。
