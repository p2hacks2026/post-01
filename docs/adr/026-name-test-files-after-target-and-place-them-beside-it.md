# テストファイルは対象と同じ名前に `.test` を付け、対象の隣に置く

## 状態

有効

## 背景

テストは Vitest で書く（[009](009-test-with-vitest.md)）。Worker のコードのテストは `test/` に置くと決めていた（[019](019-split-worker-into-routes-and-durable-objects.md)）。フロントエンドのコードのテストをどこに置くかは決めていなかった。テストファイルの名前の付け方も決めていなかった。

テストには、1 つのファイルの関数を直接呼ぶものと、Worker に `fetch` を送ったりバインディングを読み書きしたりして、複数のファイルをまとめて確かめるものがある。この ADR で決めるのは、1 つのファイルを対象にするテストである。複数のファイルをまとめて確かめるテストの置き場所は、この ADR では決めない。

## 決めたこと

- ファイル名は、対象のファイル名の拡張子の前に `.test` を入れたものにする
- 対象と同じディレクトリに置く
- `src/`、`worker/`、`shared/` のどれでも同じにする
- 1 つのテストファイルだけで使うヘルパーは、そのテストファイルの中に書く

| 対象 | テスト |
| --- | --- |
| `src/features/pdf/validatePdfFile.ts` | `src/features/pdf/validatePdfFile.test.ts` |
| `shared/limits.ts` | `shared/limits.test.ts` |

`vitest.config.ts` の `include` は、`src/`、`worker/`、`shared/` の `*.test.ts` と `*.test.tsx` を対象に含める。

## 理由

- stories は表示する部分と同じディレクトリに `<画面名>Screen.stories.tsx` の名前で置いている（[014](014-name-screen-files-screen-and-screen-container.md)）。テストも同じ置き方にすると、対象のファイルの隣を見ればテストがあるかどうかが分かる

## 検討したほかの案

### すべてのテストを `test/` に、対象と同じパスで置く

`test/worker/routes/presentations.test.ts` のように置く案である。対象のファイルを動かすたびにテストも同じように動かす必要があるので、採用しなかった。
