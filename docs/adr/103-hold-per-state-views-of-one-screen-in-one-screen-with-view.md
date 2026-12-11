# 1つの画面に状態ごとの表示があるときは、1つの Screen に `view` で持たせる

## 状態

置き換え済み（[107-hold-multiple-views-of-one-screen-in-one-screen-with-view.md](107-hold-multiple-views-of-one-screen-in-one-screen-with-view.md) を参照）

## 背景

1つの画面に状態ごとの表示があるときの持ち方は [088](088-hold-per-state-views-of-one-screen-in-one-screen-with-view.md) で決めていた。088 は、`CommentScreenContainer` が発表中は自分で WebSocket につなぐとしていた。参加リンクでは、状態で画面を切り替える部分が持つ1本の接続を発表中のコメント画面に配ることにしたので（[101](101-connect-join-switch-before-lookup-and-share-one-websocket-with-child-screens.md)）、この1行が変わる。088 を全体で置き換える。

088 を書いたときの背景は次のとおりである。

仕様書の[コメント画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=135-2)は、発表中に「！」を置く表示と、発表が終了したあとに見返す閲覧専用の表示を、1つの画面として定めている。2つの表示は、スライドの枠と大きさ、スライド上の「！」、吹き出しの出し方が同じで、下に置く部品（種類のバーか、前後のボタンか）と、入力の枠の有無が違う。サーバーからの取り方も違い、発表中は WebSocket につなぎ、閲覧専用はつながない。

画面のファイルは `<画面名>Screen` と `<画面名>ScreenContainer` に分け、`<画面名>` は Figma の画面の名前とそろえる（[014](014-name-screen-files-screen-and-screen-container.md)）。複数の画面で使う画面の枠は `src/components/` に置く（[075](075-put-layout-shared-by-screens-in-components.md)）。1つの画面の中に状態ごとの表示があるときの持ち方は、決めていなかった。スタート画面は、入力と待機の2つの表示を `StartScreen` の props の `view` で分けていた。

## 決めたこと

- 1つの画面に状態ごとの表示があるときは、1つの `<画面名>Screen` に持たせる。props は `view` で判別できる union にし、表示ごとに要る props だけを持たせる
- `<画面名>ScreenContainer` も1つにする。どの表示を出すかを呼び出し側（状態で画面を切り替える部分など）が決めるときは、props を `view` で分ける。サーバーからの取り方が表示ごとに違うときは、表示ごとのコンポーネントを同じファイルの中に分ける
- 表示の間で共通の部分は、`src/screens/<画面名>/` に切り出す。その画面だけで使うので、`src/components/` には置かない
- stories は `<画面名>Screen.stories.tsx` に、すべての表示の分を書く
- 最初に当てはめるのはコメント画面である。発表中の表示と閲覧専用の表示を `CommentScreen` の `view`（`presenting` と `read-only`）で分け、共通の部分を `CommentSlideStage` と `useExclamationBubbles` に置く。`CommentScreenContainer` は、発表中は状態で画面を切り替える部分から WebSocket の接続を受け取ってメッセージを受け、閲覧専用はメッセージを受けずに発表と「！」の一覧を1回だけ引く（[101](101-connect-join-switch-before-lookup-and-share-one-websocket-with-child-screens.md)）

スタート画面のつなぐ部分は、発表の状態を受け取り、参加の記録と合わせて自分で表示を選ぶ。表示を選ぶのがつなぐ部分自身なので、props を `view` で分ける決まりには当たらない。

## 理由

- コードの画面の数と名前が、仕様書と Figma の画面とそろう。[014](014-name-screen-files-screen-and-screen-container.md) の名前の決め方のままで済む
- スタート画面の `view` と同じ形になる
- 吹き出しの出し方のように2つの表示で同じ決まりは、共通の部分の1か所を直せば両方に効く
- props を union にすると、閲覧専用の表示に送信のハンドラーを渡すような、ありえない組み合わせを型で防げる
- 切り出しの前と後で、発表中の表示の stories 8つの画面写真がバイト単位で一致することを確かめた

## 検討したほかの案

### 閲覧専用を別の画面にする

`ReadOnlyCommentScreen` を作り、共通の部分は [075](075-put-layout-shared-by-screens-in-components.md) にしたがって `src/components/` に置く案である。発表中の `CommentScreen` の props は変わらない。仕様書では1つの画面が、コードでは2つの画面になり、名前も Figma とずれるので、採用しなかった。

### 1つの props に、どちらの表示でも使わない props を省ける形で並べる

`onSubmit` や `onPreviousSlide` を省ける props にする案である。どちらの表示かを props の有無で決めることになり、ありえない組み合わせを型で防げないので、採用しなかった。
