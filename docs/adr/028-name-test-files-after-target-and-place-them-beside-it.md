# テストファイルは対象と同じ名前に `.test` を付け、対象の隣に置く

## 状態

有効

## 背景

テストは Vitest で書く（[009](009-test-with-vitest.md)）。Worker のコードのテストは `test/` に置くと決めていた（[019](019-split-worker-into-routes-and-durable-objects.md)）。フロントエンドのコードのテストをどこに置くかは決めていなかった。テストファイルの名前の付け方も決めていなかった。

テストには、1 つのファイルの関数を直接呼ぶものと、Worker に `fetch` を送って、ルートのファイルと Durable Object のファイルをまとめて確かめるものがある。

## 決めたこと

- テストファイルの名前は、対象のファイル名の拡張子の前に `.test` を入れたものにする
- テストファイルは対象と同じディレクトリに置く
- `src/`、`worker/`、`shared/` のどれでも同じにする
- 複数のファイルをまとめて確かめるテストは、テストが直接呼ぶ入口のファイルを対象にする。Worker に `fetch` を送るテストは、そのリクエストを受けるルートのファイルを対象にする
- 1 つのテストファイルだけで使うヘルパーは、そのテストファイルの中に書く
- テストだけを置くディレクトリは作らない
- `src/routes/` にはテストファイルを置かない。テストが要る処理は `src/screens/` か `src/features/` に書き、そこにテストを置く。oxlint で、`src/routes/` のファイルが `vitest` を import するとエラーにする

| 対象 | テスト |
| --- | --- |
| `src/features/pdf/validatePdfFile.ts` | `src/features/pdf/validatePdfFile.test.ts` |
| `shared/limits.ts` | `shared/limits.test.ts` |
| `worker/routes/presentations.ts`（`/api/presentations` に `fetch` を送るテスト） | `worker/routes/presentations.test.ts` |

`vitest.config.ts` の `include` は、`src/`、`worker/`、`shared/` の `*.test.ts` と `*.test.tsx` を対象にする。

## 理由

- stories は表示する部分と同じディレクトリに `<画面名>Screen.stories.tsx` の名前で置いている（[014](014-name-screen-files-screen-and-screen-container.md)）。テストも同じ置き方にすると、対象のファイルの隣を見ればテストがあるかどうかが分かる
- Worker に `fetch` を送るテストをルートのファイルの隣に置き、`test/` と `test/tsconfig.json` を消して、型チェックとテストが通ることを確かめた。テストファイルは `worker/tsconfig.json` で型チェックされる
- 置き場所を対象の隣の 1 つにすると、テストを書くときにどこに置くかを判断しなくて済む
- `src/routes/` の中のファイルは、TanStack Router がルートのファイルとして読む。`src/routes/index.test.ts` を置いてビルドすると、ルートを export していないという警告が出ることを確かめた。ビルドは通り、ルートの一覧は変わらなかった
- Vitest の関数は `vitest` から import する（[029](029-write-tests-with-test-and-import-from-vitest.md)）ので、テストファイルは必ず `vitest` を import する。`src/routes/` にテストファイルを置くと oxlint がエラーを出し、`src/features/` に置いたテストではエラーが出ないことを確かめた
- `src/routes/` には URL に関することだけを書く（[013](013-split-frontend-into-routes-screens-features-components.md)）。テストが要る処理は `src/routes/` の外に置くことになる

## 検討したほかの案

### Worker を通すテストだけを `test/` に置く

Cloudflare の手順は、テストを `test/` に置き、テスト用の tsconfig を分ける形である（[Write your first test](https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/)）。1 つのファイルを対象にするテストは隣に、Worker を通すテストは `test/` に置く案である。テストごとにどちらに置くかの判断が要るので、採用しなかった。

### すべてのテストを `test/` に、対象と同じパスで置く

`test/worker/routes/presentations.test.ts` のように置く案である。対象のファイルを動かすたびにテストも同じように動かす必要があるので、採用しなかった。
