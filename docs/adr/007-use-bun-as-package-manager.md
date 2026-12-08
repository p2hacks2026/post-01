# パッケージマネージャーは bun にする

## 状態

有効

## 背景

パッケージマネージャーを決める必要があった。フロントエンドは API と同じ Worker から配信するので（[002](002-build-frontend-as-vite-react-spa.md)）、ビルドは1回で完結する。workspace で複数のパッケージに分けることはしない。

## 決めたこと

- パッケージマネージャーは bun にする。依存パッケージのインストールと、`package.json` のスクリプトの起動に使う

## 理由

- チームのメンバーが bun を使い慣れている
- インストールの速さを重視して選んだ。速さは自分たちでは測っていない
- Wrangler と Cloudflare Vite plugin のインストールの手順に bun を使う例が載っている（[Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/)、[Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/get-started/)）

## 検討したほかの案

### pnpm

pnpm を採用するのは、workspace で複数のパッケージを管理する場合だと考えた。今回はビルドが1回で完結し、workspace を使わないので採用しなかった。
