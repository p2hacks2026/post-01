# テーマ変数で塗る SVG は、vite-plugin-svgr で React のコンポーネントとして import する

## 状態

有効

## 背景

スタート画面の見出しに、サービス名「Premote」のロゴを出すことになった（#180）。ロゴは Figma にライト用（Group 81）とダーク用（Group 82）があり、違うのは文字の色だけである。赤い「！」はどちらもテーマ変数の `primary`（#ff2d42）と同じ色で、ダーク用の文字の色はテーマ変数の `dark-text`（#eeeeee）と同じ色である。

ロゴの色をテーマ変数から取れば、変数の値を変えたときにロゴも同じ色になる。`<img>` で出した SVG はページとは別の文書として描かれるので、ページで定義したテーマ変数を読めない。テーマ変数で塗るには、SVG をページの中に `<svg>` の要素として置く必要がある。一方、SVG の形を JSX に書き写すと、Figma から書き出したファイルと見比べにくくなる。

「！」の種類のアイコンは、SVG ファイルを Vite の URL として import し、`<img>` で出している（[059](059-put-exclamation-kind-icons-as-svg-in-features-and-look-up-by-kind-id.md)）。このアイコンは色を SVG の中に値で書いているので、テーマ変数を読む必要がない。

## 決めたこと

- テーマ変数で塗る SVG は、SVG ファイルのままリポジトリに置き、[vite-plugin-svgr](https://github.com/pd4d10/vite-plugin-svgr) 5.x で React のコンポーネントとして import する。`import PremoteLogoLight from "./premote-logo-light.svg?react"` のように、末尾に `?react` を付ける
- SVG の中では `fill="var(--color-primary, #ff2d42)"` のように、テーマ変数と、変数が読めないときの値を書く
- プラグインは Vite（`vite.config.ts`）、Storybook（`.storybook/main.ts`）、Vitest（`vitest.config.ts`）の3つの設定に足す。`?react` の import の型は `tsconfig.json` の `types` に `vite-plugin-svgr/client` を足して宣言する
- `?react` を付けない SVG の import は今までどおり URL を返す。「！」の種類のアイコン（[059](059-put-exclamation-kind-icons-as-svg-in-features-and-look-up-by-kind-id.md)）は変えない
- SVGR の設定は既定のままにし、SVGO で最適化しない。ファイルに書いた `mask` の id、`role`、`aria-label` はそのまま残る

## 理由

- SVG ファイルの中に `var()` の色、`mask`、`role` と `aria-label` を書いておけば、コンポーネントとして import したときに、そのまま `<svg>` の要素として出る。Storybook で、ライト用を明るい背景に、ダーク用を暗い背景に置き、Figma と同じ色で出ることを確かめた
- SVG ファイルとして置くので、Figma から書き出したファイルとの違いを、ファイルどうしで見比べられる
- 既定で `?react` の付いた import だけを変換するので、URL として import している既存の SVG に影響しない
- peer dependency は `vite: ">=3.0.0"` で、このリポジトリの Vite 8 で動く。依存は `@svgr/core`、`@svgr/plugin-jsx`、`@rollup/pluginutils` の3つである
- 手元で `bun run lint`、`fmt:check`、`typecheck`、`build`、`test` と Storybook が通ることを確かめた

## 検討したほかの案

### SVG の形を JSX に書き写す

依存は増えない。Figma から書き出し直したときに JSX へ写し直す手間がかかり、書き出したファイルと見比べにくいので採らなかった。

### `<img>` で出し、色を SVG の中に値で書く

依存は増えず、「！」の種類のアイコンと同じ出し方になる。テーマ変数の値を変えたときに、ロゴの色だけが古い値のまま残るので採らなかった。

### SVG を React のコンポーネントにする変換を自分で書く

Vite のプラグインとして同じことを自前で書くことになり、保守の手間が増えるので採らなかった。
