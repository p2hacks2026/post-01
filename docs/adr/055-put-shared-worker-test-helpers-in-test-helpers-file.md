# 複数のテストファイルで使う Worker のテスト用のヘルパーは `worker/test-helpers.ts` に置く

## 状態

有効

## 背景

1つのテストファイルだけで使うヘルパーは、そのテストファイルの中に書く（[028](028-name-test-files-after-target-and-place-them-beside-it.md)）。複数のテストファイルで使うヘルパーの置き場所は決めていなかった。

発表を作る関数（`createPresentation`）は、ID、元のファイル名、ページ数を必ず受け取る（[054](054-store-pdf-in-r2-before-creating-row-in-d1.md)）。テストの中で発表を作るテストファイルは5つあり、どれも同じ仮の値で発表を作る。この値を書く場所を決める必要があった。

前提は次のとおりである。

- テストファイルは対象の隣に置く。テストだけを置くディレクトリは作らない（[028](028-name-test-files-after-target-and-place-them-beside-it.md)）
- Vitest は名前が `.test.ts` か `.test.tsx` で終わるファイルをテストファイルとして実行する。`vitest.config.ts` の `include` に書いてある
- `worker/test-setup.ts` は `vitest.config.ts` の `setupFiles` に書いてあり、D1 にマイグレーションを適用する

## 決めたこと

- 複数のテストファイルで使う Worker のテスト用のヘルパーは、`worker/test-helpers.ts` に置く
- `worker/test-setup.ts` は残し、`setupFiles` で実行する準備だけを書く
- テストファイルでないファイルは、`worker/test-helpers.ts` を import しない。lint では確かめない
- 発表を作る関数の入力はテストのために省略できる形にしない。発表が要るテストは `worker/test-helpers.ts` の `createTestPresentation` で、仮の値を入れた発表を作る
- 発表を作る関数そのものを確かめるテストは、関数を直接呼ぶ
- フロントエンドのテスト用のヘルパーの置き場所は、この ADR では決めない

## 理由

- `worker/test-helpers.ts` は名前が `.test.ts` で終わらないので、Vitest がテストファイルとして実行しない
- `bun run build` の出力を検索し、`createTestPresentation` が含まれないことを確かめた
- `worker/test-setup.ts` は Vitest が実行するファイルで、ヘルパーはテストファイルが import して使うファイルである。呼ばれ方が違うので、ファイルを分けた
- 発表を作る関数の入力を省略できる形にすると、元のファイル名やページ数を渡していない呼び出しが、型エラーにならない

## 検討したほかの案

### 発表を作る関数の入力を省略できる形にする

テスト用のヘルパーが要らない。値を渡していない呼び出しが型エラーにならないので、採用しなかった。

### 対象の隣に置く

`worker/db/presentations.test-helpers.ts` のように、ヘルパーが使う対象の隣に置く案である。テストファイルの置き方（[028](028-name-test-files-after-target-and-place-them-beside-it.md)）とそろう。ヘルパーは今は1つなので、ファイルを1つにまとめた。採用しなかった。

### `worker/test-setup.ts` に書く

ファイルの数が増えない。Vitest が実行する準備と、テストファイルが import して使う関数が、1つのファイルに入る。採用しなかった。

### テスト用のディレクトリを作る

ヘルパーが増えても置き場所が1つで済む。テストだけを置くディレクトリは作らないと決めている（[028](028-name-test-files-after-target-and-place-them-beside-it.md)）。採用しなかった。

### それぞれのテストに仮の値をそのまま書く

新しいファイルが要らない。同じ3つの値を、発表を作るすべての箇所に書くことになる。採用しなかった。
