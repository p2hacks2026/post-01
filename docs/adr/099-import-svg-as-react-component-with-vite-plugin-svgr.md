# 置いた場所の文字の色で塗る SVG は、vite-plugin-svgr で React のコンポーネントとして import する

## 状態

有効

## 背景

スタート画面の見出しに、サービス名「Premote」のロゴを出すことになった（#180）。ロゴの文字の部分は置いた場所の文字の色で出す。スタート画面のカードは明るい色だが、暗い色に変える予定がある（#214）ので、どちらの色のカードでも見えるようにしたい。

SVG の中の `currentColor` は `<img>` で出すと置いた場所の文字の色にならない。文字の色で塗るには、SVG をページの中に `<svg>` の要素として置く必要がある。一方、SVG の形を JSX に書き写すと、Figma から書き出したファイルと見比べにくくなる。

「！」の種類のアイコンは、SVG ファイルを Vite の URL として import し、`<img>` で出している（[059](059-put-exclamation-kind-icons-as-svg-in-features-and-look-up-by-kind-id.md)）。このアイコンは色を SVG の中で決めているので、文字の色で塗る必要がない。

## 決めたこと

- 置いた場所の文字の色で塗る SVG は、SVG ファイルのままリポジトリに置き、[vite-plugin-svgr](https://github.com/pd4d10/vite-plugin-svgr) 5.x で React のコンポーネントとして import する。`import PremoteLogo from "./premote-logo.svg?react"` のように、末尾に `?react` を付ける
- プラグインは Vite（`vite.config.ts`）、Storybook（`.storybook/main.ts`）、Vitest（`vitest.config.ts`）の3つの設定に足す。`?react` の import の型は `tsconfig.json` の `types` に `vite-plugin-svgr/client` を足して宣言する
- `?react` を付けない SVG の import は今までどおり URL を返す。「！」の種類のアイコン（[059](059-put-exclamation-kind-icons-as-svg-in-features-and-look-up-by-kind-id.md)）は変えない
- SVGR の設定は既定のままにし、SVGO で最適化しない。ファイルに書いた `mask` の id、`role`、`aria-label` はそのまま残る

## 理由

- SVG ファイルの中に `currentColor`、`mask`、`role` と `aria-label` を書いておけば、コンポーネントとして import したときに、そのまま `<svg>` の要素として出る。Storybook で、明るい背景と暗い背景のどちらでも、ロゴの文字が背景の文字の色で出ることを確かめた
- SVG ファイルとして置くので、Figma から書き出したファイルとの違いを、ファイルどうしで見比べられる
- 既定で `?react` の付いた import だけを変換するので、URL として import している既存の SVG に影響しない
- peer dependency は `vite: ">=3.0.0"` で、このリポジトリの Vite 8 で動く。依存は `@svgr/core`、`@svgr/plugin-jsx`、`@rollup/pluginutils` の3つである
- 手元で `bun run lint`、`fmt:check`、`typecheck`、`build`、`test` と Storybook が通ることを確かめた

## 検討したほかの案

### SVG の形を JSX に書き写す

依存は増えない。Figma から書き出し直したときに JSX へ写し直す手間がかかり、書き出したファイルと見比べにくいので採らなかった。

### `<img>` で出し、文字の色ごとに SVG を用意する

カードの色が変わるたびに SVG ファイルを足すことになり、ロゴの形が複数のファイルに重なるので採らなかった。

### CSS の `mask-image` で SVG を切り抜き、背景色に文字の色を使う

文字の色で塗れるが、塗れる色が1色になる。ロゴの赤い「！」を別の色で出せないので採らなかった。

### SVG を React のコンポーネントにする変換を自分で書く

Vite のプラグインとして同じことを自前で書くことになり、保守の手間が増えるので採らなかった。
