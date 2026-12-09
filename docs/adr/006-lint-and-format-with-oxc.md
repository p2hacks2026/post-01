# lint は oxlint、整形は oxfmt で行う

## 状態

置き換え済み（[067-lint-with-oxlint-including-type-aware-rules-and-format-with-oxfmt.md](067-lint-with-oxlint-including-type-aware-rules-and-format-with-oxfmt.md) を参照）

## 背景

linter と formatter を決める必要があった。スタイルは Tailwind CSS で書くので（[003](003-style-with-tailwind-css.md)）、クラスを多く書く。動作の速さと、Tailwind のクラスの並べ替えに対応していることを重視する。

## 決めたこと

- lint は oxlint、整形は oxfmt で行う （oxcと呼ぶ）
- oxfmt の `sortTailwindcss` を有効にして、Tailwind のクラスを並べ替える

## 理由

- oxfmt に Tailwind のクラスを並べ替える機能があり、関数の名前を指定すると、その引数の中のクラスも対象になる（[Sorting](https://oxc.rs/docs/guide/usage/formatter/sorting.html)）。Tailwind v4 での動作と、`cva()` の中のクラスが並べ替えられるかは、ドキュメントに記載がなく、確かめていない
- oxlint に React、jsx-a11y、import のルールがある（[Linter](https://oxc.rs/docs/guide/usage/linter.html)）
- VS Code、Zed、JetBrains の拡張機能があり、保存時に整形できる（[Editors](https://oxc.rs/docs/guide/usage/formatter/editors.html)）
- 動作の速さを重視して選んだ。速さは自分たちでは測っていない

## 検討したほかの案

### Biome

lint と整形を 1 つのツールと 1 つの設定ファイルで行える。Tailwind のクラスの並べ替えと動作の速さを優先、また oxc を使って困る部分が見つからなかったので、採用しなかった。Biome の並べ替えの対応状況は、詳しく確かめていない。  
今後開発を進める上で oxc 大きな問題が見つかった場合、 biome に移行する可能性はゼロではない。
