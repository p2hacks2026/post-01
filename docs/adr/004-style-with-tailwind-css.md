# スタイルは Tailwind CSS で書き、Figma のバリアブルをテーマ変数に写す

## 状態

有効

## 背景

スタイルの書き方を決める必要があった。デザインは Figma で作り、実装は Figma のデザインに忠実にしたい。アニメーションには Motion を使う（[003](003-use-motion-for-animation.md)）。

## 決めたこと

スタイルは Tailwind CSS v4 で書く。

- Figma のバリアブル（色、余白、角丸など）は、Tailwind の `@theme` にテーマ変数として写す
- 色、余白、角丸は必ずテーマ変数を通して指定し、クラスに値を直接書かない
- 部品のバリアントは `class-variance-authority` で書く。クラス名の結合には `clsx` と `tailwind-merge` を使う
- Motion で動かす要素には、`transition-*` と、`translate-*`・`scale-*`・`rotate-*` のクラスを付けない。動かす要素の初期位置は Motion の側で指定する

## 理由

- `@theme` に書いたテーマ変数は CSS 変数としても出力され、`var(--color-...)` で参照できる（[Theme variables](https://tailwindcss.com/docs/theme)）。Figma のバリアブルを変えたときに直す場所が 1 か所になり、アニメーションの値にも同じ変数を使える
- data 属性に反応するバリアントがある（[Data attributes](https://tailwindcss.com/docs/hover-focus-and-other-states)）。部品が data 属性で表す状態に合わせて、スタイルを書ける
- Tailwind v4 の `translate-*`・`scale-*`・`rotate-*` は、`transform` ではなく `translate`・`scale`・`rotate` の個別のプロパティを出力する（[translate](https://tailwindcss.com/docs/translate)、[scale](https://tailwindcss.com/docs/scale)、[rotate](https://tailwindcss.com/docs/rotate)）。Motion は `transform` に書き込むとみていて、同じ要素に両方があると移動や拡大が二重にかかると推測している。Motion の側の動きは確かめていない

## 検討したほかの案

### CSS Modules

アニメーションのライブラリとの相性に差がなく、Tailwind CSS から変える理由がなかったので採用しなかった。CSS Modules はクラス名を変換するので、クラス名で要素を選んで動かすコードでは、変換後の名前を参照する書き方になる。
