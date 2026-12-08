# `shared/` のコードは `@shared/` のエイリアスで import する

## 状態

有効

## 背景

フロントエンドと Worker の両方が使うコードは `shared/` に置いている（[031](031-split-worker-and-put-shared-code-in-shared.md)）。`shared/` はリポジトリのルートにあるので、`src/features/pdf/` のような深い場所から相対パスで import すると `../../../shared/limits` になる。ファイルを移すたびに `../` の数が変わり、数を間違えても見た目では気づきにくい。

## 決めたこと

- `shared/` のコードは、`src/` と `worker/` のどこからでも `@shared/<ファイル名>` で import する。相対パスでは import しない
- エイリアスは `tsconfig.json` の `paths` に1か所だけ書く。Vite、Vitest、Storybook は `resolve.tsconfigPaths` でこの `paths` を読む
- `worker/tsconfig.json` は `tsconfig.json` を継承しているので、`paths` を書かない
- `src/` の中と `worker/` の中の import には、エイリアスを作らない

## 理由

- `paths` を1か所に書く形で、次のことを確かめた
  - `src/` の型チェックと `worker/` の型チェックが通る
  - Vitest で、`src/` に置いたテストと `worker/` に置いたテストのどちらからも `@shared/limits` の値を import できる
  - `vite build` で、ブラウザー向けの出力と Worker 向けの出力のどちらにも `@shared/limits` の値が入る
- Storybook は `vite.config.ts` を読まない設定にしているので、`.storybook/main.ts` にも `resolve.tsconfigPaths` を書いた。Storybook のビルドは通るが、`shared/` を import する stories がないので、Storybook でエイリアスが解決されることは確かめていない

## 検討したほかの案

### Vite の `resolve.alias` に書く

`vite.config.ts`、`vitest.config.ts`、`.storybook/main.ts` のそれぞれに `resolve.alias` を書く案である。型チェックのために `tsconfig.json` の `paths` も要るので、同じ対応を4か所に書くことになる。片方だけを直すと、型チェックは通るのにビルドが失敗する、という食い違いが起きるので、採用しなかった。
