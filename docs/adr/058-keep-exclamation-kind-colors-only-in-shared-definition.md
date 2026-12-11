# 「！」の種類の色は `shared/exclamation-kinds.ts` の定義だけに持つ

## 状態

置き換え済み（[115-keep-exclamation-kind-colors-and-comment-text-colors-only-in-shared-definition.md](115-keep-exclamation-kind-colors-and-comment-text-colors-only-in-shared-definition.md) を参照）

## 背景

「！」の種類の色は、`shared/exclamation-kinds.ts` の定義と、`src/styles/index.css` の `@theme` のテーマ変数（`--color-reaction-*`）の両方にあった。テーマ変数は、色は必ずテーマ変数を通して指定するという決まり（[003](003-style-with-tailwind-css.md)）に合わせて置いたもので、どの画面からも使われていなかった。

前提は次のとおりである。

- Figma の「！」の md は、種類の数、名前、色を1か所の定義から読み、定義を変えるだけで種類を増減できるようにすると定めている
- 種類の ID は Worker が入力の検証に使うので、定義は `shared/` に置いている（[050](050-split-worker-and-pass-connection-kind-to-durable-object-in-header.md)）
- HTML 出力は、ファイルの外のものを読み込まない1つのファイルで、種類の色をファイルの中に値として入れる

## 決めたこと

- 種類の色は `shared/exclamation-kinds.ts` の定義の `color` だけに持つ。`@theme` に種類の色のテーマ変数は置かない
- 画面で種類の色を使うときは、定義の `color` を `style` で渡す。これは、色をテーマ変数を通して指定する決まり（[003](003-style-with-tailwind-css.md)）の例外とする

```tsx
<span style={{ backgroundColor: kind.color }} />
```

- 例外にするのは種類の色だけである。ほかの色は、これまでどおりテーマ変数を通して指定する

種類の色には `bg-*` や `text-*` のクラスを使えなくなる。

## 理由

- 色が1か所にあるので、種類を増減するときに直す場所が定義だけになり、Figma の md の定めに合う
- 定義の `color` は値なので、CSS を読めない HTML 出力からもそのまま使える

## 検討したほかの案

### 定義とテーマ変数の両方に持ち、テストで一致を確かめる

画面は `bg-reaction-*` のようなクラスで書ける。種類を増減するたびに2か所を直すことになり、Figma の md の定めに合わないので採用しなかった。

### テーマ変数だけに持つ

定義から `color` を消す案である。HTML 出力のように CSS を読めない場所で、色を別に持つ必要が出るので採用しなかった。
