# フロントエンドは Vite + React + TanStack Router の SPA にし、API と同じ Worker から配信する

## 状態

有効

## 背景

フロントエンドをどのフレームワークで作り、どう配信するかを決める必要があった。前提は次のとおり。

- 実行基盤は Cloudflare Workers（[001](001-run-on-cloudflare-workers.md)）
- API は Hono で書き、フロントエンドからは Hono RPC で呼ぶ予定
- UI は React で書きたい
- 将来、Google Cloud に移す可能性がある
- 画面の主な処理は、PDF の描画、発表者の操作との同期、リアクションの表示で、どれもブラウザーで動く
- 発表ごとの ID をパスに含む画面が複数ある

## 決めたこと

フロントエンドは、Vite でビルドした React の SPA にする。サーバーサイドレンダリングはしない。

- ビルドと開発サーバーには `@cloudflare/vite-plugin` を使う
- ビルドした静的ファイルは Workers の Static Assets に置き、Hono の API と同じ Worker から配信する
- アセットにないパスには `index.html` を返す（`assets.not_found_handling` を `"single-page-application"` にする）
- ブラウザー側のルーティングには TanStack Router を使う

SPA にしたことで、最初の表示は JavaScript を読み込んだあとになる。URL ごとに違う OGP を出すには、別の仕組みが要る。

## 理由

- サーバーで HTML を作っておくと役立つ画面がない。PDF の描画、同期、リアクションの表示はブラウザーで動く
- サーバー側のコードが Hono だけになる。SSR のフレームワークを足すと、Hono とは別にサーバー側の層が増える
- Static Assets を付けた Worker は、静的ファイルの配信と Worker のコードの両方を扱える。どのパスで Worker を先に動かすかは `assets.run_worker_first` で指定する（[Static Assets の Binding](https://developers.cloudflare.com/workers/static-assets/binding/)、[SPA の設定](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/)）
- `@cloudflare/vite-plugin` を使うと、開発中も Worker のコードが workerd で動く（[Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/)）
- Hono RPC のクライアントは、サーバーのルートの型から入力と出力の型を推論する（[RPC](https://hono.dev/docs/guides/rpc)）。フロントエンドと API が同じリポジトリにあれば、型をそのまま共有できる
- TanStack Router は、パスのパラメーターと search params に型が付き、画面の間の移動を型で確かめられる（[Overview](https://tanstack.com/router/latest/docs/framework/react/overview)）。API の呼び出しにも Hono RPC で型が付くので、URL から API までを型でつなげられる
- 成果物が静的ファイルと Hono のアプリだけなので、Google Cloud に移すときに書き直す範囲が小さいと推測している。移行は試していない

## 検討したほかの案

### Next.js

SSR が役立つ画面がないので採用しなかった。Next.js を使うと、Hono とは別に Next.js のサーバー側の層が増える。Cloudflare Workers で Next.js を動かす方法として Cloudflare が既定で推奨している vinext は、beta とされている（[Next.js](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)）。

### React Router

ルーターの候補として挙がった。型の付き方を優先して TanStack Router にした。詳しい比較はしていない。
