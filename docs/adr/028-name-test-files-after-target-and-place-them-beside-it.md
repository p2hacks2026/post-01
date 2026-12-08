# テストファイルは対象と同じ名前に `.test` を付け、対象の隣に置く

## 状態

有効

## 背景

テストは Vitest で書く（[009](009-test-with-vitest.md)）。Worker のコードのテストは `test/` に置くと決めていた（[019](019-split-worker-into-routes-and-durable-objects.md)）。フロントエンドのコードのテストをどこに置くかは決めていなかった。テストファイルの名前の付け方も決めていなかった。

テストには、1 つのファイルの関数を直接呼ぶものと、Worker に `fetch` を送ったりバインディングを読み書きしたりして、複数のファイルをまとめて確かめるものがある。

## 決めたこと

### 1 つのファイルを対象にするテスト

- ファイル名は、対象のファイル名の拡張子の前に `.test` を入れたものにする
- 対象と同じディレクトリに置く
- `src/`、`worker/`、`shared/` のどれでも同じにする

| 対象 | テスト |
| --- | --- |
| `src/features/pdf/validatePdfFile.ts` | `src/features/pdf/validatePdfFile.test.ts` |
| `shared/limits.ts` | `shared/limits.test.ts` |

### Worker を通すテスト

Worker に `fetch` を送るテストと、バインディング（D1、R2、Durable Objects）を読み書きして確かめるテストは、対象が 1 つのファイルに決まらない。このテストは `test/` に置く。

- ファイル名は `<確かめるもの>.test.ts` にする。`<確かめるもの>` は kebab-case で書く（例: `test/presentation.test.ts`）
- `test/` の中にディレクトリは作らない

### ヘルパーとセットアップ

- 1 つのテストファイルだけで使うヘルパーは、そのテストファイルの中に書く
- 複数のテストファイルで使うヘルパーと、Vitest の `setupFiles` に渡すファイルは `test/` に置く。ファイル名に `.test` は付けない

### Vitest の設定

`vitest.config.ts` の `include` は、`src/`、`worker/`、`shared/`、`test/` の `*.test.ts` と `*.test.tsx` を対象にする。

## 理由

- stories は表示する部分と同じディレクトリに `<画面名>Screen.stories.tsx` の名前で置いている（[014](014-name-screen-files-screen-and-screen-container.md)）。テストも同じ置き方にすると、対象のファイルの隣を見ればテストがあるかどうかが分かる
- Worker を通すテストは、ルートのファイル、Durable Object のファイル、データベースのファイルをまとめて動かす。どのファイルの隣に置くかを決められないので、`test/` に置く
- Worker を通すテストを `test/` に置く形は、Cloudflare の手順と同じである（[Write your first test](https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/)）。`test/tsconfig.json` は `@cloudflare/vitest-plugin/types` を読み込んでいて、`cloudflare:test` の型は `test/` の中だけで使える

## 検討したほかの案

### すべてのテストを対象の隣に置く

Worker を通すテストを、入口になるルートのファイルの隣に置く案である。置き場所が 1 つに決まる。データベースやバケットだけを確かめるテストには入口になるルートのファイルがないので、採用しなかった。

### すべてのテストを `test/` に、対象と同じパスで置く

`test/worker/routes/presentations.test.ts` のように置く案である。対象のファイルを動かすたびにテストも同じように動かす必要があるので、採用しなかった。
