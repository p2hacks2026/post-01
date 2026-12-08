# bun と Node.js のバージョンをリポジトリのファイルで固定する

## 状態

有効

## 背景

開発する人の手元、CI、デプロイのビルドで、同じバージョンの bun と Node.js を使いたい。パッケージマネージャーは bun である（[007](007-use-bun-as-package-manager.md)）。`bun run` は、Vite や Wrangler のような Node.js 向けの CLI を既定では Node.js で実行する（[Bun runtime](https://bun.com/docs/runtime)）ので、Node.js も要る。CI とデプロイに何を使うかと、手元でバージョンをそろえる方法は、まだ決めていない。

## 決めたこと

- bun のバージョンは `package.json` の `packageManager` に書く
- Node.js のバージョンは `.node-version` に書く

## 理由

- Workers Builds は bun のバージョンを `packageManager` から、Node.js のバージョンを `.node-version` から決める（[Build image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/)）
- GitHub Actions の setup-bun は、バージョンの指定がなければ `packageManager` を読む（[setup-bun](https://github.com/oven-sh/setup-bun)）。setup-node は `node-version-file` に `.node-version` を指定できる（[setup-node](https://github.com/actions/setup-node)）
- CI とデプロイに Workers Builds と GitHub Actions のどちらを使うことになっても、同じファイルを読ませられる
