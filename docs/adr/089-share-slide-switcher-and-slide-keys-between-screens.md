# スライドを前後に切り替えるボタンとキー操作は、`SlideSwitcher` と `useSlideKeys` に1つずつ置き、画面ごとに書かない

## 状態

置き換え済み（[099-choose-slide-keys-per-screen-by-name-in-one-table.md](099-choose-slide-keys-per-screen-by-name-in-one-table.md) を参照）

## 背景

発表者ツール画面とコメント画面の閲覧専用の表示は、どちらも前後のボタンでスライドを切り替える。ボタンの見た目は同じで、Figma ではコンポーネント「[スライドの切り替え](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=924-444)」と、発表者ツール画面のフレームの中のボタンとして描かれている。キーボードの操作も、2つの画面の md で同じに定められている。→ と Space で次に、← で前に切り替え、フォーカスのあるボタンは押さない。最初と最後のスライドでは、それより先に切り替えようとしても何も起きない。

それまでは、発表者ツール画面がボタンとキー操作の処理を画面の中に書いていた。押したキーから向きを決める判定は、`src/features/display-window/slide-keys.ts` の `slideDirectionOf` にまとめてある（[087](087-forward-slide-keys-from-display-window-over-broadcast-channel.md)）。Figma のコンポーネントは `src/components/` に、機能だけで使う hooks は `src/features/` に置く（[013](013-split-frontend-into-routes-screens-features-components.md)）。`src/features/` の機能の間では import しない（[063](063-check-relative-imports-between-features.md)）。

## 決めたこと

- 前後のボタンは `src/components/SlideSwitcher.tsx` に置く。出しているスライドの番号と、切り替えられる中で最も後ろのスライドの番号を受け取り、最初と最後では押せない側のボタンを止めて薄く出す
- キー操作は `src/features/display-window/useSlideKeys.ts` に置く。どのキーで切り替えるかは、同じ機能の `slideDirectionOf` で決める。window で keydown と keyup を capture で受け、→、←、Space の既定の動きを止めてから切り替える。メニューや確認を出している間は、`paused` でキーを止めずに通す
- 発表者ツール画面とコメント画面は、どちらもこの2つを使い、画面の中にボタンとキー操作を書かない

`SlideSwitcher` は `src/features/` を import できないので、最初と最後でボタンを止める判定は、`SlideSwitcher` と `useSlideKeys` のそれぞれに書く。

## 理由

- 同じ見た目と操作が2か所に書かれていると、片方だけを直す食い違いが起きやすい。[075](075-put-layout-shared-by-screens-in-components.md) で、画面の枠を画面ごとに書かなかったのと同じ理由である
- 発表者ツール画面の9つの stories で、置き換える前と後の画面写真を比べた。6つはバイト単位で一致した。2つは「みんなの新着！」の枠の角などの1画素と4画素の差で、色の差は最大で 6/255 だった。前後のボタンの場所に差はなかった。残りの1つは、play で操作している途中の違う時点を撮ったものだった
- 置き換えたあとに、スライドの切り替えを確かめる play を開き、ブラウザーのコンソールにエラーが出ないことを確かめた。わざと失敗させた play では、コンソールにエラーが出ることも確かめた
- 置き換えたあとの発表者ツール画面を手元の開発サーバーで開き、次のことを確かめた
  - 計測スタートのボタンにフォーカスがある状態で Space を押すと、スライドが進み、計測は始まらない
  - 最初のスライドでの ← と、最後のスライドでの → では、スライドが変わらない
  - メニューを開いている間は、→ を押してもスライドが変わらない
- フォーカスのあるボタンに Space が届くと keyup で押されるので、keydown だけでなく keyup も止める。これは発表者ツール画面の処理をそのまま移した
- `useSlideKeys` を `slideDirectionOf` と同じ機能に置くと、キーから向きを決める判定が1か所のままになる。機能の間で import しない決まりがあるので、別の機能に置くと、同じ判定をもう1つ書くことになる

## 検討したほかの案

### コメント画面に、発表者ツール画面と同じボタンとキー操作を別に書く

発表者ツール画面に触らずに済む。同じ見た目と操作が2か所に残り、直すときに両方を直す必要があるので、採用しなかった。

### キー操作の hook を `src/features/slide-navigation/` のような別の機能に置く

コメント画面からは、発表画面のウィンドウと関係のない名前の機能を使える。キーから向きを決める判定を `slideDirectionOf` と別にもう1つ書くことになり、[087](087-forward-slide-keys-from-display-window-over-broadcast-channel.md) で1か所にまとめた判定が2か所に分かれるので、採用しなかった。

### キー操作も `SlideSwitcher` の中に持たせる

部品を1つ置くだけで済む。`src/components/` の部品が window のキーを受けることになり、メニューを出している間に止める判定も部品に渡すことになる。見た目の部品と、画面全体で受けるキー操作を分けるため、採用しなかった。
