# 同期には Durable Objects を使い、発表1つにつき Durable Object を1つ作る

## 状態

有効

## 背景

実行基盤は Cloudflare Workers で、同期に Cloudflare のどのサービスを使うかは別の ADR で決めることにしていた（[001](001-run-on-cloudflare-workers.md)）。

1つの発表には複数の画面がつながる。発表の状態と現在のスライドはサーバーが1つだけ持ち、変わったら、つながっているすべての画面に届ける必要がある。

## 決めたこと

- 同期には Durable Objects を使う
- 発表1つにつき Durable Object を1つ作る。その発表につなぐ WebSocket は、すべてその Durable Object が受ける
- Durable Object のクラスは、ストレージが SQLite のクラスとして作る
- クラスは `wrangler.jsonc` の `migrations` で定義する
- Durable Object のバインディングは、`wrangler.jsonc` の `previews` ブロックにも書く
- データをどこに保存するかと、URL から Durable Object をどう引くかは、この ADR では決めない

## 理由

- Cloudflare のドキュメントは、Durable Objects を使う場面として、複数のクライアントが同じ状態を扱う場面と、WebSocket の接続を長く保つ場面を挙げている（[Rules of Durable Objects](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/)）
- 同じドキュメントは、調整が必要な単位ごとに Durable Object を1つ作るように勧めていて、単位の例にチャットルームやゲームのセッションを挙げている。発表は、この単位に当たると判断した
- Durable Objects は Worker からバインディングで呼べるので、API と同じ Worker に置ける（[001](001-run-on-cloudflare-workers.md)、[008](008-build-api-with-hono.md)）
- Cloudflare のドキュメントは、新しく作るクラスには、ストレージが SQLite の Durable Objects を勧めている（[Storage options](https://developers.cloudflare.com/workers/platform/storage-options/)）。Workers の無料プランで使えるのも、ストレージが SQLite の Durable Objects だけである（[Pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)）
- Durable Object のクラスを1つ作り、開発サーバーとテストのそれぞれで、WebSocket の接続を受けてメッセージを送れることを確かめた。どちらも手元の workerd で動く（[002](002-build-frontend-as-vite-react-spa.md)、[009](009-test-with-vitest.md)）
- Previews のドキュメントは、Durable Object を使う設定には、Worker から export したクラスと `migrations` が要ると書いている。バインディングを `env` から読むコードでは、`previews` ブロックにもバインディングを書くように書いている（[Resources and isolation](https://developers.cloudflare.com/workers/previews/resources/)）
- `previews` ブロックに書いたバインディングが、ビルドで出力される設定ファイルに残ることを確かめた。この設定でデプロイした Preview に WebSocket をつなぎ、Durable Object からメッセージが届くことも確かめた

## 検討したほかの案

### すべての発表を1つの Durable Object で扱う

Cloudflare のドキュメントは、すべてのリクエストを受ける Durable Object を1つだけ作らないように書いている（[Rules of Durable Objects](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/)）。採用しなかった。

### クラスを `exports` で定義する

Cloudflare のドキュメントは、新しい Worker には `migrations` の代わりに `exports` を使うように勧めている（[Legacy class migrations](https://developers.cloudflare.com/durable-objects/reference/durable-object-class-migrations-legacy/)）。手元の開発サーバーでは、`exports` で定義しても動くことを確かめた。

`exports` でデプロイした Worker は、`migrations` に戻せない。`migrations` から `exports` へは、データを移さずに移れる（[Durable Object class exports](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/)）。Previews のドキュメントは `migrations` を使う形で書かれているので、採用しなかった。
