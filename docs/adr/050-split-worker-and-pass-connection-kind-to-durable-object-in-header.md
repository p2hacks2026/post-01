# Worker のコードは `routes` と `durable-objects` に分け、フロントエンドと共有するコードは `shared/` に置く

## 状態

有効

## 背景

Worker で動くコードは `worker/` に置き、入口は `worker/index.ts` にしている（[011](011-split-code-into-src-and-worker.md)）。API は Hono で書き、ルートをチェーンでつないで、その型をフロントエンドに export する（[008](008-build-api-with-hono.md)）。Durable Object のクラスは、Hono のアプリと同じ Worker から export できる（[008](008-build-api-with-hono.md)）。テストは Vitest で書き、Worker のコードは workerd の中で動かす（[009](009-test-with-vitest.md)）。

Worker のコードの置き方は [031](031-split-worker-and-put-shared-code-in-shared.md) で決めていた。031 は、WebSocket の接続だけはリクエストをそのまま Durable Object の `fetch` に渡すと決めていた。その後、ルートが接続の種類をヘッダーに入れて渡すと決めた（[049](049-pass-connection-kind-in-header-and-keep-it-in-websocket-tags.md)）。031 の「そのまま渡す」を外して、残りを決め直す必要があった。

決める必要があったのは次の3つである。

- `worker/` の中の分け方
- フロントエンドと Worker の両方が使うコードの置き場所
- Vitest の設定の置き場所

## 決めたこと

コードを次のように置く。

| 場所 | 置くもの |
| --- | --- |
| `worker/index.ts` | Worker の入口。`routes/` のルートを1つの Hono のアプリにつなぎ、その型を export する。Durable Object のクラスもここから export する |
| `worker/routes/` | Hono のルート。HTTP に関すること（パス、入力の検証、応答の形）だけを書く |
| `worker/durable-objects/` | Durable Object のクラス |
| `shared/` | フロントエンドと Worker の両方が使うコード。WebSocket で送るメッセージの型など |

- `worker/routes/` には、リソースごとに1つのファイルを置く。それぞれのファイルが Hono のインスタンスを1つ export する
- `worker/durable-objects/` には、クラスごとに1つのファイルを置く。ファイル名は、クラス名を kebab-case にしたものにする
- import の向きは `worker/index.ts` → `routes` → `durable-objects` の一方向にする
- Durable Object のクラスでは、リクエストのパスを読まない。パスと入力は `routes` のファイルで読み、メソッドの引数で渡す。WebSocket の接続だけは、リクエストを `fetch` に渡す。接続の種類はルートがヘッダーに入れる（[049](049-pass-connection-kind-in-header-and-keep-it-in-websocket-tags.md)）
- `shared/` のコードは `src/` と `worker/` を import しない。ブラウザーだけにある API も、Workers だけにある API も使わない
- `src/` が `worker/` から import するのは型だけにする。`worker/` は `src/` を import しない
- Vitest の設定は `vitest.config.ts` に書き、`vite.config.ts` と分ける
- データを保存するコードの置き場所は、この ADR では決めない
- テストの置き場所は [028](028-name-test-files-after-target-and-place-them-beside-it.md) で決めていて、この ADR では決めない

## 理由

- Hono のドキュメントは、大きなアプリを作るときに、リソースごとのファイルに Hono のインスタンスを置き、`app.route()` でつなぐ書き方を勧めている（[Best Practices](https://hono.dev/docs/guides/best-practices)）
- `routes` と `durable-objects` は、どちらも役割の名前である。フロントエンドの `src/` も役割の名前で分けている（[013](013-split-frontend-into-routes-screens-features-components.md)）
- Cloudflare のドキュメントは、Durable Object を呼ぶときに RPC のメソッドを使うように勧めている。`Request` を送って `Response` を受け取る必要があるときは、`fetch` を使うと書いている（[Invoke methods](https://developers.cloudflare.com/durable-objects/best-practices/create-durable-object-stubs-and-send-requests/)）。WebSocket の例は、接続のリクエストを `fetch` で Durable Object に渡している（[Use WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)）
- Hono のルートから WebSocket の接続を `fetch` で Durable Object に渡す形が、開発サーバーとテストで動くことを確かめた
- ルートは呼ばれたパスから接続の種類が分かる。種類をヘッダーに入れて渡せば、Durable Object でパスを読まずに済む。ヘッダーを足して `fetch` に渡す形が、開発サーバーとテストで動くことを確かめた
- `wrangler types` が作る `Env` の型は、Durable Object のクラスを `worker/index.ts` から参照する。Hono のアプリと Durable Object のクラスを `worker/index.ts` から export して、`src/` の型チェックと `worker/` の型チェックがどちらも通ることを確かめた
- `shared/` は、`src/` の tsconfig と `worker/` の tsconfig の両方に入れた。`shared/` に `document` を書くと、`worker/` の型チェックが失敗することを確かめた。Workers だけにある `WebSocketPair` を書いたときは、どちらの型チェックも通った。Workers だけにある API を使っていないかは、型チェックでは分からない
- `src/` から `shared/` の値を import してビルドし、ブラウザー向けの出力にその値が入ることを確かめた
- 両方が使うコードを `shared/` に置くと、`src/` が `worker/` から import するものは、API の型（[008](008-build-api-with-hono.md)）だけで済む
- Cloudflare の手順は、プラグインを `vitest.config.ts` に書く形である（[Write your first test](https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/)）。この形でテストが通ることを確かめた。`vite.config.ts` に Vitest の設定を書く形は試していない

## 検討したほかの案

### Durable Object のディレクトリを、扱う対象の名前にする

`worker/presentation/presentation.ts` のように、扱う対象の名前でディレクトリを作る案である。最初はこの形で作った。`routes/presentations.ts` と `presentation/presentation.ts` が並び、どちらが何をするファイルかが名前から分からなかったので、採用しなかった。

### 両方が使うコードを `worker/` に置く

`src/` が `worker/` のコードを import する案である。`src/` と `worker/` は、動く場所ごとに分けている（[011](011-split-code-into-src-and-worker.md)）。ブラウザーで動くコードを `worker/` に置くことになるので、採用しなかった。
