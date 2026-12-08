# API は Hono で書き、フロントエンドからは Hono RPC で呼ぶ

## 状態

有効

## 背景

API のフレームワークと、フロントエンドから API を呼ぶ方法を決める必要があった。API は Cloudflare Workers で動かし（[001](001-run-on-cloudflare-workers.md)）、フロントエンドの SPA と同じ Worker に置く（[002](002-build-frontend-as-vite-react-spa.md)）。フロントエンドと API のコードは同じパッケージにある（[007](007-use-bun-as-package-manager.md)）。

## 決めたこと

- API は Hono で書く
- フロントエンドからは Hono RPC のクライアント（`hc`）で API を呼ぶ
- サーバー側ではルートをチェーンでつないで定義し、その型を export する

## 理由

- Hono には Cloudflare Workers 向けの手順があり、バインディングに型を付けられる（[Cloudflare Workers](https://hono.dev/docs/getting-started/cloudflare-workers)）
- Hono RPC は、サーバーが export した型から、バリデーターで指定した入力の型と、出力の型をクライアントで推論する（[RPC](https://hono.dev/docs/guides/rpc)）。フロントエンドと API が同じパッケージにあるので、型をそのまま import できる
- ブラウザー側のルーティングにも型が付くので（[002](002-build-frontend-as-vite-react-spa.md)）、URL から API までを型でつなげられる
- Durable Objects を使う場合も、Durable Object のクラスを Hono のアプリと同じ Worker から export できる（[Cloudflare Durable Objects](https://hono.dev/examples/cloudflare-durable-objects)）
- ルートが増えるほど IDE が遅くなるという注意と、その対策が載っている（[RPC](https://hono.dev/docs/guides/rpc)）。ルートが少ないうちは問題にならないと推測している
