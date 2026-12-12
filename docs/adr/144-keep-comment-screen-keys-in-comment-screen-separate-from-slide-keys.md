# コメント画面のキー操作は `src/screens/comment/comment-keys.ts` に独立して持つ

## 状態

有効

## 背景

発表者ツール画面と発表画面に映る画面でスライドを切り替えるキーは、[109](109-choose-slide-keys-per-screen-by-name-in-one-table.md) で `src/features/display-window/slide-keys.ts` の表に画面ごとの組としてまとめると決めていた。

#321 で、コメント画面に「1〜6 による種類の選択とスライド上への設置」「← → による種類の循環切替」「↑ ↓ による前後のスライド移動（#322 で接続）」「Enter による送信」「Esc による入力欄のフォーカス解除」「入力欄外での文字キーによる入力欄へのフォーカス移動と入力開始」を足すことになった。コメント画面のキー判定を `src/features/display-window/slide-keys.ts` に入れるか、コメント画面の中に独立して持つかを決める必要があった。

## 決めたこと

- コメント画面のキー判定は `src/screens/comment/comment-keys.ts` に純粋関数（`commentKeyAction`）と種類切替の補助関数（`stepKindId`、`kindIdAt`）として持つ
- `src/features/display-window/slide-keys.ts` はこれまでどおり発表者ツール画面と発表画面に映る画面のスライド切替専用とし、変更しない
- `commentKeyAction` は入力欄にフォーカスがあるか（`inputFocused`）、カーソルがスライド上にあるか（`cursorOnSlide`）、キーボードでフォーカスを移したボタン上か（`onButton`）とキーイベントを受け取り、コメント画面の操作（`selectKind`、`stepKind`、`stepSlide`、`submit`、`blurInput`、`focusInputAndType`）または `null` を返す
- ボタン上の `Enter` をボタンに任せるかどうかの判定は、[109](109-choose-slide-keys-per-screen-by-name-in-one-table.md) と同じく `focusin` の時点で `:focus-visible` だった要素だけを対象にする
- 日本語の変換中の `Enter` を送信にしない判定には、既存の `src/components/submit-key.ts`（`isSubmitKey`）を使う

## 理由

- `src/features/display-window/slide-keys.ts` は発表者のスライド切替（`SlideStep`）と `BroadcastChannel` での転送を扱うモジュールである。コメント画面のキーは、種類の選択・スライド上への設置・入力欄へのフォーカス移動と解除・コメント送信・聴取者側だけのスライド移動といった固有の操作が中心で、`SlideStep` の表には収まらない
- コメント画面では `inputFocused` や `cursorOnSlide`、Shift を伴う文字入力（`!` や英大文字など）を扱う必要があり、修飾キー付きを一律に弾く `slideStepOf` とは判定の条件が異なる
- 判定を `src/screens/comment/comment-keys.ts` に純粋関数として切り出すことで、コメント画面固有の条件と境界（変換中の Enter/Esc、キーリピートの除外、入力欄フォーカス中と外の違い、端での循環、`↑`/`↓` の拡張口）をユニットテストで直接確かめられる
- 発表者ツール画面と発表画面に映る画面のキー管理は [109](109-choose-slide-keys-per-screen-by-name-in-one-table.md) のまま維持でき、既存のテストや挙動に影響しない

## 検討したほかの案

### `src/features/display-window/slide-keys.ts` にコメント画面の組を足す

すべての画面のキーを 1 ファイルに集められる。一方で、`display-window` がコメント入力欄のフォーカス状態やリアクションの種類といったコメント画面固有の概念を抱えることになり、既存の `SlideStep` の型や発表者側のスライド切替と責務が混ざるため、採用しなかった。

### `↑` `↓` だけを `slide-keys.ts` に置き、残りをコメント画面に書く

スライド移動のキーだけを 109 の表に揃えられる。しかし、コメント画面の 1 つの `keydown` ハンドラーで「入力欄フォーカス中は `↑` `↓` も文字入力へ通す」と判定する必要があるため、キーの判定が 2 か所に分かれて食い違いやすくなる。採用しなかった。
