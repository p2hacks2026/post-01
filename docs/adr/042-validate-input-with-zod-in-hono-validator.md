# 入力の検証は zod のスキーマで書き、Hono の `validator` から呼ぶ

## 状態

有効

## 背景

API は Hono で書き、フロントエンドからは Hono RPC で呼ぶ（[008](008-build-api-with-hono.md)）。Hono RPC はバリデーターで指定した入力の型をクライアントで推論する（[008](008-build-api-with-hono.md)）。失敗の応答の形は決めてある（[041](041-return-api-errors-as-status-and-error-code.md)）。

ルートが受け取る入力を何で検証するかを決める必要があった。入力には、割合で表した位置、定義にある種類、字数に上限のある文章のように、値の範囲を確かめるものがある。

## 決めたこと

- 入力の検証には zod を使う
- ルートでは `hono/validator` の `validator` の中で、スキーマの `safeParse` を呼ぶ。失敗したときは `invalid_input` の応答を返す（[041](041-return-api-errors-as-status-and-error-code.md)）
- 複数のルートが使う検証の関数は `worker/validators.ts` に置く
- 画面の入力の検証にも使うスキーマは `shared/` に置く。1つのルートだけが使うスキーマは、そのルートのファイルに書く
- JSON の本文のスキーマには値を別の型に変える処理を書かない
- `@hono/zod-validator` と、Hono の `defineHandler` は使わない

## 理由

- Hono のドキュメントは `validator` のコールバックの中で zod のスキーマの `safeParse` を呼ぶ書き方を載せている（[Validation](https://hono.dev/docs/guides/validation)）
- zod のドキュメントによると、`safeParse` は例外を投げずに、成功した値かエラーを持つオブジェクトを返す。スキーマから TypeScript の型を取り出せる（[Basic usage](https://zod.dev/basics)）
- zod のドキュメントは、外部の依存がないこと、Node.js とモダンブラウザーで動くこと、Zod 4 が安定版であることを書いている（[Zod](https://zod.dev/)）。`shared/` のコードはブラウザーと Workers の両方で動く必要がある（[031](031-split-worker-and-put-shared-code-in-shared.md)）。zod のスキーマを使うテストが workerd の中で通ることを確かめた
- スキーマを受け取って `validator` を返す関数を作り、ルートに渡した。クライアントで JSON の本文の型が推論されることを、型チェックで確かめた
- 入っている Hono 5.0.0 の型定義では、JSON の本文のクライアントでの型は、`validator` のコールバックが返す値の型になる。スキーマが値を別の型に変えると、クライアントが送る値の型もその型になる。パスの引数はクライアントでは文字列の型になる。パスのスライド番号を数に変えるスキーマで確かめた
- 失敗の応答を `validator` のコールバックが返すので、応答の形を自分で決められる。位置が1を超える入力に400と `invalid_input` が返ることを、テストで確かめた
- zod を足す前と後で、Worker のビルドの出力を比べた。269,091バイトから443,339バイトになり、gzip では57,664バイトから97,589バイトになった

## 検討したほかの案

### Hono の `defineHandler` にスキーマを渡す

入っている Hono 5.0.0 の `defineHandler` は Standard Schema のスキーマを直接受け取る。ルートの記述が短くなる。型定義のコメントに experimental と書かれていて、API が変わるかもしれないとある。検証に失敗したときの応答は `{ error, issues }` の形になり、決めた形（[041](041-return-api-errors-as-status-and-error-code.md)）と違う。採用しなかった。

### `@hono/zod-validator`

zod のスキーマを渡すと検証するミドルウェアである（[Validation](https://hono.dev/docs/guides/validation)）。パッケージが1つ増える。`validator` の中で `safeParse` を呼ぶ形で足りたので、採用しなかった。試してはいない。

### ライブラリを使わずに書く

依存が増えない。検証の条件と入力の型を、別々に書いて合わせることになる。採用しなかった。

### valibot

入っていないライブラリで、試していない。zod はほかのパッケージの依存としてすでに入っていた。採用しなかった。
