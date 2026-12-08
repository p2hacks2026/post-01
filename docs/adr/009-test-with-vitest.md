# テストは Vitest で書き、Worker のコードは workerd の中で動かす

## 状態

有効

## 背景

テストのフレームワークを決める必要があった。API は Cloudflare Workers で動く（[001](001-run-on-cloudflare-workers.md)）。Worker のコードは workerd というランタイムで動く（[Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/)）。ビルドには Vite を使い（[002](002-build-frontend-as-vite-react-spa.md)）、パッケージマネージャーは bun である（[007](007-use-bun-as-package-manager.md)）。

## 決めたこと

- テストは Vitest で書く
- Worker のコードのテストは `@cloudflare/vitest-plugin` を使って workerd の中で動かす
- テストは `bun run test` で起動する。`bun test` は使わない

## 理由

- `@cloudflare/vitest-plugin` は、テストをローカルの workerd の中で動かす（[Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/)）。KV、D1、R2、Durable Objects などのバインディングは、ローカルで再現される
- `@cloudflare/vitest-plugin` は Vitest 4.1以上と Vitest 5 に対応している（[Write your first test](https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/)）
- Cloudflare の手順は `vitest.config.ts` にプラグインを書く形である。`@cloudflare/vite-plugin` を入れた Vite の設定（[002](002-build-frontend-as-vite-react-spa.md)）と共有できるかは、読んだドキュメントに記載がなく、確かめていない
- `bun test` と打つと、Vitest ではなく bun のテストランナーが動く。Vitest のドキュメントは、bun をパッケージマネージャーにするときは `bun run test` を使うように書いている（[Getting Started](https://vitest.dev/guide/)）

## 検討したほかの案

### bun のテストランナー

`bun test` はテストを Bun のランタイムで動かす（[Test runner](https://bun.com/docs/test)）。このページには workerd の中でテストを動かす方法が載っていなかったので、採用しなかった。
