# フロントエンドのコードは `src/` に、Worker のコードは `worker/` に置く

## 状態

有効

## 背景

フロントエンドの SPA と API のコードは同じパッケージにあり（[007](007-use-bun-as-package-manager.md)）、SPA は API と同じ Worker から配信する（[002](002-build-frontend-as-vite-react-spa.md)）。フロントエンドのコードはブラウザーで動き、API のコードは workerd で動く。この2種類のコードを置くディレクトリと、その名前を決める必要があった。

## 決めたこと

- フロントエンドのコードは `src/` に置く
- Worker で動くコードは `worker/` に置く。Worker の入口は `worker/index.ts` にする

## 理由

- Cloudflare の React 向けの手順は、フロントエンドを `src/` に、Worker を `worker/index.ts` に置く形である（[React](https://developers.cloudflare.com/workers/framework-guides/web-apps/react/)）。Vite plugin のチュートリアルも同じ置き方である（[Tutorial](https://developers.cloudflare.com/workers/vite-plugin/tutorial/)）
- 動く場所ごとにディレクトリが分かれているので、tsconfig を分けて、`src/` では DOM の型を、`worker/` では Workers の型を使う設定にできる。`src/` では `process` が、`worker/` では `document` が型エラーになることを確かめた

## 検討したほかの案

### `src/` と `api/`

フロントエンドも同じ Worker から配信されるので、`worker` より `api` のほうが分かりやすいという意見があった。ルート直下に `api` というディレクトリがあるのは不自然だと判断して、採用しなかった。

### `src/` の下にフロントエンドと Worker のコードを並べる

Cloudflare のテンプレートには、`src/react-app/` と `src/worker/` に分けているものがある（[vite-react-template](https://github.com/cloudflare/templates/tree/main/vite-react-template)）。`src/` の下に2つ並べる置き方でも、型チェックとビルドが通ることは確かめた。React 向けの手順と同じ置き方で足りると判断して、採用しなかった。
