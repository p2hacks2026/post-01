# 「！」の種類のアイコンは SVG で `src/features/exclamation/` に置き、種類の ID から引く

## 状態

有効

## 背景

「！」の種類には、種類ごとのアイコンがある。Figma のコメント画面の種類のバーにある、種類の色の角丸の四角に顔を載せた 40px の絵である。Tabler Icons（[025](025-use-tabler-icons.md)）にはない絵なので、Figma から書き出して置く必要があった。置き場所と、種類の定義（`shared/exclamation-kinds.ts`）からアイコンを引く形を決める必要があった。

## 決めたこと

- アイコンは Figma から SVG で書き出し、`src/features/exclamation/icons/<種類の ID>.svg` に置く。背景の四角も SVG に含める
- `src/features/exclamation/kind-icons.ts` に、種類の ID からアイコンを引く対応表 `EXCLAMATION_KIND_ICONS` を置く。型は `Record<ExclamationKindId, string>` で、値は Vite が SVG の import に返す URL である
- 画面では `<img>` の `src` に渡して出す

```tsx
<img src={EXCLAMATION_KIND_ICONS[kind.id]} alt={kind.name} />
```

- 種類を足すときは、定義に種類を足し、SVG を置き、対応表に足す

SVG には背景の四角の色が入るので、種類の色を変えるときは、定義（[058](058-keep-exclamation-kind-colors-only-in-shared-definition.md)）と SVG の両方を直すことになる。

## 理由

- 対応表の型を `Record<ExclamationKindId, string>` にすると、定義に種類を足して対応表に足し忘れたときに型チェックが失敗する。対応表から種類を1つ消すと、`tsc` が失敗することを確かめた
- `shared/` のコードは `src/` を import しない（[050](050-split-worker-and-pass-connection-kind-to-durable-object-in-header.md)）。アイコンを使うのは画面だけなので、`src/` に置いた
- 「！」の表示は複数の画面で使う機能なので、`src/features/` に置いた（[013](013-split-frontend-into-routes-screens-features-components.md)）
- 背景の四角を含めると、Figma の絵をそのまま使え、使う側が四角を組み立てずに済む

## 検討したほかの案

### 顔だけを SVG にし、背景の四角は定義の色で描く

色が SVG に重複しない。使う側が毎回、四角と顔を組み立てることになるので採用しなかった。

### `shared/` に SVG の文字列で置く

Worker からも使える。アイコンを使うのは画面だけで、絵のデータが TypeScript のファイルに入るので採用しなかった。
