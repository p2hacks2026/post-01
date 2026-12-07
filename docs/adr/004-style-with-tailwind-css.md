# スタイルは Tailwind CSS で書き、Figma のバリアブルをテーマ変数に写す

## 状態

有効

## 背景

スタイルの書き方を決める必要があった。実装は Figma のデザインに忠実にしたい。

## 決めたこと

- スタイルは Tailwind CSS v4 で書く
- Figma のバリアブル（色、余白、角丸など）を Tailwind の `@theme` にテーマ変数として写す。色、余白、角丸は必ずテーマ変数を通して指定する
- 部品のバリアントは `class-variance-authority` で書く
- Motion で動かす要素には、`transition-*` と、`translate-*`・`scale-*`・`rotate-*` のクラスを付けない

## 理由

- Figma のバリアブルを変えたときに、直す場所が `@theme` の 1 か所になる。テーマ変数は CSS 変数としても出力されるので、アニメーションの値にも使える（[Theme variables](https://tailwindcss.com/docs/theme)）
- Tailwind v4 の `translate-*` などは、`transform` とは別の個別のプロパティを出力する（[translate](https://tailwindcss.com/docs/translate)）。Motion が書き込む `transform` と同じ要素にあると、移動や拡大が二重にかかると推測している

## 検討したほかの案

### CSS Modules

アニメーションのライブラリとの相性に差がなく、チームメンバーが Tailwind CSS に慣れており、変える理由がなかったので採用しなかった。
