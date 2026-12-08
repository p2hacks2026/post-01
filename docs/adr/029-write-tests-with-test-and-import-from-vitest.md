# テストは `test` で書き、Vitest の関数は `vitest` から import する

## 状態

有効

## 背景

テストは Vitest で書く（[009](009-test-with-vitest.md)）。Vitest では、テストを `test` と `it` のどちらでも書ける。`describe` でテストをまとめることもできる。`test` や `expect` は、設定の `globals` を有効にすると import せずに使える（[Vitest の globals](https://vitest.dev/config/#globals)）。どの書き方にそろえるかを決める必要があった。

## 決めたこと

- テストは `test` で書く。`it` は使わない
- `describe` は、1 つのテストファイルで複数の関数やコンポーネントをテストするときだけ使う。`describe` の名前は、対象の関数やコンポーネントの名前にする
- `describe` を入れ子にしない
- `test`、`expect`、`describe`、`vi` などの Vitest の関数は `vitest` から import する。`globals` は有効にしない

```ts
import { describe, expect, test } from "vitest";
import { clampPage, parsePage } from "./page";

describe("parsePage", () => {
  test("数字でない文字列のとき null を返す", () => {
    expect(parsePage("abc")).toBeNull();
  });
});

describe("clampPage", () => {
  test("ページ数を超えたとき最後のページを返す", () => {
    expect(clampPage(10, 3)).toBe(3);
  });
});
```

## 理由

- テストの名前は「〜のとき〜になる」の形で書く（[022](022-write-test-names-in-japanese.md)）。`it` は英語の文の主語になる書き方なので、日本語の名前には `test` を使う
- テストファイルは対象のファイルごとに分ける（[028](028-name-test-files-after-target-and-place-them-beside-it.md)）。対象が 1 つならファイル名で対象が分かるので、`describe` は要らない
- `globals` を有効にすると、型のために tsconfig の `types` に `vitest/globals` を足す必要がある（[Vitest の globals](https://vitest.dev/config/#globals)）。tsconfig は `src/`、`worker/`、`test/` の 3 つに分かれていて、テストはそのどれにも置く。import する形なら tsconfig を変えずに済む
- 今あるテストは、すべてこの形で書いている
