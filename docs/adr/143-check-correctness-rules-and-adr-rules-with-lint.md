# lint では correctness のルールと、ADR の決まりのうちルールで表せるものを確かめる

## 状態

有効

## 背景

lint で確かめるルールは [074](074-check-correctness-rules-and-adr-rules-with-lint.md) で決めていた。074 は `setWebSocketAutoResponse` を呼ばないことを、[048](048-do-not-send-heartbeat-messages-over-websocket.md) の決まりとして確かめていた。048 を置き換え、Durable Object が `setWebSocketAutoResponse` で `"pong"` を返すことにしたので（[141](141-send-ping-every-5-seconds-and-answer-pong-with-durable-object-auto-response.md)）、このルールを外す。確かめる決まりの表の1行が変わるので、074 を全体で置き換える。

074 を書いたときの背景は次のとおりである。

lint は oxlint で行う（[073](073-lint-with-oxlint-including-type-aware-rules-and-format-with-oxfmt.md)）。`.oxlintrc.json` は `correctness` のカテゴリを error にし、`src/` の層の向き（[013](013-split-frontend-into-routes-screens-features-components.md)、[014](014-name-screen-files-screen-and-screen-container.md)）と、`src/routes/` にテストを置かないこと（[028](028-name-test-files-after-target-and-place-them-beside-it.md)）を `no-restricted-imports` で確かめていた。機能間の import は、専用の検査でも確かめている（[063](063-check-relative-imports-between-features.md)）。ほかの ADR の決まりは、lint で確かめていなかった。

どのルールを有効にするかを決める必要があった。

## 決めたこと

- `correctness` のカテゴリを error にする。ほかのカテゴリは全体では有効にせず、要るルールを名前で足す
- `correctness` のルールのうち、`vi.fn()` に型引数を求めるルールは切る。文字列を `[...text]` のように展開することは検出しない
- ADR の決まりのうち oxlint のルールで表せるものは、ルールにして確かめる。エラーメッセージを設定できるルールでは、メッセージにもとの ADR の番号を書く
- ADR の決まりのうち、次のものを確かめる

| 確かめること | ADR |
| --- | --- |
| `src/` の層の向きと、`src/routes/` が import する画面のファイル | [013](013-split-frontend-into-routes-screens-features-components.md)、[014](014-name-screen-files-screen-and-screen-container.md) |
| `src/routes/` のファイルが `vitest` を import しない | [028](028-name-test-files-after-target-and-place-them-beside-it.md) |
| `worker/index.ts` → `routes` → `durable-objects` の向き | [050](050-split-worker-and-pass-connection-kind-to-durable-object-in-header.md) |
| `shared/` が `src/` と `worker/` を import しない。`worker/` が `src/` を import しない。`src/` が `worker/` から import するのは型だけ | [050](050-split-worker-and-pass-connection-kind-to-durable-object-in-header.md) |
| `shared/` が `cloudflare:` で始まるモジュールを import しない | [050](050-split-worker-and-pass-connection-kind-to-durable-object-in-header.md) |
| `shared/` を相対パスで import しない | [033](033-import-shared-code-with-alias.md) |
| `worker/db/` が `routes` と `durable-objects` を import しない。列の `.primaryKey()` を使わない | [038](038-use-drizzle-for-d1-and-apply-migrations-with-wrangler.md) |
| テストを `test` で書く。Vitest の関数を `vitest` から import する | [029](029-write-tests-with-test-and-import-from-vitest.md) |
| `test` に渡す名前に日本語の文字が入っている | [022](022-write-test-names-in-japanese.md) |
| アイコンのコンポーネントに `size` と `color` の props を渡さない | [025](025-use-tabler-icons.md) |
| `@hono/zod-validator` を import しない | [042](042-validate-input-with-zod-in-hono-validator.md) |
| `c.notFound()` を呼ばない | [041](041-return-api-errors-as-status-and-error-code.md) |

- テストファイルは、`worker/index.ts` を import しないことを確かめる対象から外す
- ADR にない決まりとして、次のものをエラーにする
  - `==` と `!=`
  - React のフックの決まりに反する呼び出し
  - `any`
  - `console.error` のほかの `console` の呼び出し
  - import の循環と、同じモジュールを2回 import すること
  - 型だけの import を、`import type` を使わずに書くこと
  - await のない Promise。Drizzle のクエリのように `then` を持つだけのものも含める
  - Promise を返す関数を、戻り値を使わない引数に渡すこと。JSX の属性に渡すことは対象にしない
  - 条件に Promise をそのまま書くこと
  - `switch` で union の分岐が抜けること。`default` があれば抜けていないと見なす
  - `type` のない `button`、中身のない要素を閉じタグで書くこと、要らない Fragment、要らない波かっこ、`={true}` と書いた属性、配列の添字を `key` にすること
- `expect` には、2つめの引数にメッセージを渡してよい
- 使われていない `oxlint-disable` のコメントはエラーにする
- 色、余白、角丸がテーマ変数を通して指定されているか（[003](003-style-with-tailwind-css.md)）は、lint で確かめない
- テストファイルでないファイルが `worker/test-helpers.ts` を import しないことは、[055](055-put-shared-worker-test-helpers-in-test-helpers-file.md) で決めたとおり、lint で確かめない
- `src/screens/` でルーターの関数を呼ばないこと（[013](013-split-frontend-into-routes-screens-features-components.md)）を lint で確かめるかどうかは、この ADR では決めない
- ファイル名の決まりと、それを lint で確かめるかどうかは、この ADR では決めない

## 理由

- `setWebSocketAutoResponse` のルールを外したあと、lint が通ることを確かめた

以下は 074 の理由で、今回は確かめ直していない。

### ルールが検出することを確かめた

- 足したルールごとに、決まりを破るファイルを一時的に置いて、oxlint が検出することを確かめた。これらのファイルは残していない
- ルールを足す前のコードに、足したルールを実行すると、検出は4件だった。`worker/routes/presentations.test.ts` の `worker/index.ts` の import、テンプレート文字列に入れた `URLSearchParams`、引数のない `toThrow()`、型引数のない `vi.fn()` である。1件めはテストファイルを対象から外し、残りはコードを直した
- そのあと main に入ったコードを取り込むと、14件が検出された。JSX の属性に渡した Promise を返す関数が3件、文字列の展開が3件、型引数のない `vi.fn()` が6件、`String()` に渡した `FormData` の値が2件である。`String()` の2件はコードを直し、残りは下のとおりルールの設定を変えた

### `no-restricted-imports` を override ごとに書く

- 同じファイルに当たる override が複数あると、`no-restricted-imports` の設定は、後ろの override が前の override を置き換えた。`src/**` に当たる override を後ろに足すと、`src/screens/` のファイルで `routes` の import が検出されなくなった
- そのため、ファイルに当たる override のそれぞれに、同じパターンを書いている
- `allowTypeImports` を付けたパターンは、`import type` を検出せず、値の import を検出した

### テストファイルで `worker/index.ts` の import を確かめない

- `worker/routes/presentations.test.ts` は、バインディングを差し替えてリクエストを送るために `worker/index.ts` のアプリを import している
- このテストは500と `internal_error` の応答を確かめている。その応答は `worker/index.ts` の `onError` が返す（[041](041-return-api-errors-as-status-and-error-code.md)）

### ルールの設定

- await のない Drizzle の `insert` は、`typescript/no-floating-promises` の既定の設定では検出されなかった。`checkThenables` を有効にすると検出された。有効にしても、ルールを足す前のコードで検出は増えなかった
- `no-restricted-properties` は、オブジェクトの名前とプロパティの名前で見る。`c.notFound()` は、ハンドラーの引数の名前が `c` のときだけ検出される。`worker/index.ts` の `app.notFound(...)` は検出されなかった
- `.primaryKey()` は検出され、表の定義の `primaryKey({ columns: [...] })` は検出されなかった
- `vitest/valid-title` の `mustMatch` に、ひらがな、カタカナ、漢字のどれかを含む正規表現を渡した。英語だけの名前の `test` は、`describe` の中でも外でも検出された。`describe` の名前は対象にしていない。名前が「〜のとき〜になる」の形であることは確かめていない
- `vitest/valid-expect` は、既定の設定では `expect(値, メッセージ)` を検出した。ルールを足す前のテストの3か所がこの書き方で、テストは通っている。`maxArgs` を2にすると検出されなくなった
- `typescript/switch-exhaustiveness-check` は、既定の設定では `default` のある `switch` も検出した。`considerDefaultExhaustiveForUnions` を有効にすると検出されなくなった
- `typescript/no-misused-promises` の `checksVoidReturn` の `attributes` を無効にすると、`onClick` のような JSX の属性に渡した Promise を返す関数は検出されなくなった。`forEach` の引数に渡した Promise を返す関数と、条件に書いた Promise は検出された
- `typescript/no-misused-spread` の `allow` に `string` を渡すと、文字列の展開は検出されなくなった。オブジェクトに展開した `Map` は検出された
- 検出された文字列の展開の3件は、文章を1文字ずつに分けて、長さを数えたり切り詰めたりする処理だった
- `react/forbid-component-props` の `disallowedForPatterns` に `Icon*` を渡すと、`Icon` で始まるコンポーネントの `size` と `color` だけが検出された

### lint で確かめないもの

- oxlint のルールの一覧に、名前に `tailwind` を含むルールはなかった。Tailwind のクラスを見るルールはないと判断した
- `shared/` で Workers だけにある API を使っていないかは、型チェックでは分からない（[050](050-split-worker-and-pass-connection-kind-to-durable-object-in-header.md)）。lint で検出するのは `cloudflare:` で始まるモジュールの import だけで、`WebSocketPair` のようなグローバルは確かめていない

## 検討したほかの案

### `suspicious` のカテゴリを有効にする

ルールを足す前のコードで117件が検出された。109件は `react/react-in-jsx-scope` で、JSX を書くファイルが `React` を import していないことを指す。`tsconfig.json` の `jsx` は `react-jsx` なので、`React` の import は要らない。残りの8件は、`onopen` などへの代入、CSS の import、テストの `sort()`、外側の変数と同じ名前の引数だった。採用しなかった。

### `style`、`pedantic`、`restriction` のカテゴリを有効にする

ルールを足す前のコードで、`style` の `no-magic-numbers` が330件、`sort-keys` が143件、`restriction` の `oxc/no-async-await` が166件検出された。今の書き方と合わないルールが多いと判断した。カテゴリでは有効にせず、要るルールを名前で足すことにした。

### `typescript/consistent-type-definitions` で `interface` を禁じる

ルールを足す前のコードで2件が検出された。`src/main.tsx` と `worker/test-setup.ts` で、どちらもライブラリの型に宣言を足すための `interface` である。採用しなかった。

### 引数のない `toThrow()` を検出するルールを切る

検出は1件だった。テストを直せば済むので、ルールは有効のままにした。

### 型引数のない `vi.fn()` を検出するルールを有効のままにする

はじめは検出が1件で、テストを直して有効のままにしていた。main に入ったコードを取り込むと、1つのテストファイルで6件が検出された。型引数がなくてもテストは通っている。ADR の決まりではないので、ルールを切った。

### JSX の属性に渡した Promise を返す関数も検出する

検出は3件だった。そのうち2件のあるファイルには `() => void importPdf()` の形で書いた箇所もあり、そちらは検出されなかった。イベントのハンドラーに `async` の関数をそのまま渡す書き方を、決まりで禁じてはいない。採用しなかった。

### 文字列の展開を `Array.from()` に書き換える

`Array.from(text)` は検出されない。結果は `[...text]` と同じなので、書き換えても動きは変わらない。ルールを通すためだけの書き換えになるので、採用しなかった。
