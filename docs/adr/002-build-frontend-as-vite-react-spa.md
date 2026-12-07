# フロントエンドは Vite + React + TanStack Router の SPA にし、API と同じ Worker から配信する

## 状態

有効

## 背景

フロントエンドのフレームワークと配信の方法を決める必要があった。実行基盤は Cloudflare Workers で（[001](001-run-on-cloudflare-workers.md)）、API は Hono で書き、フロントエンドからは Hono RPC で呼ぶ予定である。画面の主な処理（PDF の描画、発表者の操作との同期、リアクションの表示）は、どれもブラウザーで動く。

## 決めたこと

- フロントエンドは、Vite でビルドした React の SPA にする。サーバーサイドレンダリングはしない
- 静的ファイルは Workers の Static Assets に置き、Hono の API と同じ Worker から配信する。ビルドと開発サーバーには `@cloudflare/vite-plugin` を使う
- ブラウザー側のルーティングには TanStack Router を使う

## 理由

- サーバーで HTML を作っておくと役立つ画面がない
- サーバー側のコードが Hono だけになる
- `@cloudflare/vite-plugin` を使うと、開発中も Worker のコードが workerd で動く（[Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/)）
- TanStack Router はパスのパラメーターと search params に型が付く（[Overview](https://tanstack.com/router/latest/docs/framework/react/overview)）。API の呼び出しにも Hono RPC で型が付くので（[RPC](https://hono.dev/docs/guides/rpc)）、URL から API までを型でつなげられる

## 検討したほかの案

### Next.js

SSR が役立つ画面がなく、Hono とは別にサーバー側の層が増えるので採用しなかった。

### React Router

型の付き方を優先して TanStack Router にした。詳しい比較はしていない。
