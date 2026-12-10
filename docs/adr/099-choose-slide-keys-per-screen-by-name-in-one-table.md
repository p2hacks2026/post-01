# スライドを切り替えるキーは画面ごとの組を1つの表に置き、`useSlideKeys` と `SlideSwitcher` は画面ごとに書かない

## 状態

有効

## 背景

発表者ツール画面、発表画面に映る画面、コメント画面の閲覧専用の表示は、どれもキーでスライドを切り替える。[089](089-share-slide-switcher-and-slide-keys-between-screens.md) ではどの画面も →、Space で次、← で前に切り替えていた。キーは `src/features/display-window/slide-keys.ts` の `slideDirectionOf` で決め、画面ごとに書かなかった（[087](087-forward-slide-keys-from-display-window-over-broadcast-channel.md)）。

#240 で、発表者ツール画面と発表画面に映る画面のキーを、プレゼン用のリモコンと PowerPoint の操作に合わせて増やした。

| 画面 | 次 | 前 | 最初 | 最後 |
| --- | --- | --- | --- | --- |
| 発表者ツール画面 | →、↓、Space、Enter、PageDown | ←、↑、PageUp | Home | End |
| 発表画面に映る画面 | →、↓、Space、Enter、PageDown | ←、↑、PageUp | なし | なし |
| コメント画面の閲覧専用の表示 | →、Space | ← | なし | なし |

発表画面に映る画面は押したキーの向きだけを発表者ツール画面に送る（[087](087-forward-slide-keys-from-display-window-over-broadcast-channel.md)）。Home と End は送らない。コメント画面の閲覧専用の表示はフォーカスのあるボタンを Enter で押せるように、キーを増やさない。発表者ツール画面では現在のスライドを押しても次に切り替える。

## 決めたこと

- `slide-keys.ts` に、画面の名前（`"presenterTool"`、`"projection"`、`"comment"`）ごとのキーと切り替え方（`"previous"`、`"next"`、`"first"`、`"last"`）の表を1つ置く。キーから切り替え方を決める判定は `slideStepOf` にまとめる。画面は名前で組を選び、キーを画面の中に書かない。087 の `slideDirectionOf` は名前を変えてこの関数にした。修飾キー（Shift を含む）を押しているときと、日本語の変換中は切り替えにしない
- 発表画面に映る画面の組には前と次だけを置く。型でも前と次だけが返るので、087 のとおり向きだけを送る
- 切り替え方と今のスライドの番号から、切り替え先の番号を決める判定は `slideNumberAfter` にまとめる。最初より前、最後より後、今のスライドのままのときは切り替えない。発表者ツール画面とコメント画面のコンテナーはこの判定で番号を決める
- キー操作は `src/features/display-window/useSlideKeys.ts` に置く。画面の名前と、切り替え方を受け取るコールバック（`onSwitchSlide`）を受け取る。window で keydown と keyup を capture で受け、組にあるキーの既定の動きを止めてから、keydown でコールバックを呼ぶ。メニューや確認を出している間は、`paused` でキーを止めずに通す
- 前後のボタンは `src/components/SlideSwitcher.tsx` に置き、最初と最後では押せない側のボタンを止めて薄く出す。`src/components/` は `src/features/` を import できないので、ボタンを止める判定は `SlideSwitcher` に書く
- 発表者ツール画面とコメント画面の閲覧専用の表示は、どちらも切り替えを `onSwitchSlide` という1つのコールバックで受け取る。キー、前後のボタン、現在のスライドを押したときは、同じコールバックを呼ぶ

## 理由

- 画面ごとにキーを書くと、片方だけを直す食い違いが起きやすい。表が1つなら、画面ごとの違いを1か所で見比べられる
- 発表者ツール画面と発表画面に映る画面の前後のキーは同じなので、同じ組を元にし、発表者ツール画面に Home と End を足す形にした
- Enter をコメント画面の組に入れると、`useSlideKeys` が既定の動きを止めるので、フォーカスのあるボタン（前後のボタンや「！」）を Enter で押せなくなる
- 最初と最後で切り替えない判定を `useSlideKeys` とコンテナーの両方に書くと、Home と End を足したときに両方を直すことになる。コンテナーは発表画面のウィンドウから届いた向きでも同じ判定を使うので、判定はコンテナー側の `slideNumberAfter` だけに置いた
- フォーカスのあるボタンに Space が届くと keyup で押されるので、keydown だけでなく keyup も止める。Enter は keydown で押されるので、keydown を止めれば押されない
- 次のことを Storybook の play で確かめた。表のすべてのキーで切り替わること、フォーカスのある「発表計測スタート」が Space と Enter で押されないこと、最初のスライドで前と最初、最後のスライドで次と最後に切り替わらないこと、メニューや確認を開いている間は切り替えずに Enter や矢印キーがメニューと確認に届くこと、コメント画面の前後のボタンと「！」を Enter で押せること。`useSlideKeys` で既定の動きを止めないようにすると、発表者ツール画面とコメント画面の play が失敗することも確かめた

## 検討したほかの案

### どの画面でも同じキーで切り替える

表を分けずに済む。コメント画面の閲覧専用の表示で、フォーカスのあるボタンを Enter で押せなくなる。発表画面のウィンドウから Home と End を送ることにもなり、087 の決定を変えることになるので、採用しなかった。

### 画面ごとのキーの組を、画面から `useSlideKeys` に表で渡す

画面の中で組を決められる。同じ組を複数の画面が別々に書き、食い違いが起きやすくなるので、採用しなかった。

### `useSlideKeys` に `onPrevious`、`onNext`、`onFirst`、`onLast` を渡す

`SlideSwitcher` と同じ形になる。Home と End のない画面にも `onFirst` と `onLast` を渡すか、省ける props にすることになるので、採用しなかった。
