# PR と main のコードを GitHub Actions で検査する

## 状態

置き換え済み（[023-check-code-and-run-tests-on-github-actions.md](023-check-code-and-run-tests-on-github-actions.md) を参照）

## 背景

lint と整形には oxlint と oxfmt を使う（[006](006-lint-and-format-with-oxc.md)）。lint、整形の確認、型チェック、ビルドは `package.json` のスクリプトで実行できる。どれも手元で実行しないと動かないので、検査を通っていないコードが main に入りうる。CI に何を使うかは、[010](010-pin-bun-and-node-versions.md) を書いた時点では決めていなかった。テストは Vitest で書くと決めたが（[009](009-test-with-vitest.md)）、テストを起動するスクリプトはまだない。

## 決めたこと

- PR と、main への push のたびに、GitHub Actions でコードを検査する
- 検査するのは lint、整形の確認、型チェック、ビルドの4つ
- 検査は `package.json` のスクリプト（`lint`、`fmt:check`、`typecheck`、`build`）をそのまま呼ぶ
- PR は4つの検査がすべて通ってからマージする
- bun と Node.js のバージョンは、[010](010-pin-bun-and-node-versions.md) で決めたファイルから読む

## 理由

- GitHub Actions は ADR の番号の振り直し（[adr-renumber.yml](../../.github/workflows/adr-renumber.yml)）と PR のアサイン（[self-assign.yml](../../.github/workflows/self-assign.yml)）ですでに使っている
- スクリプトをそのまま呼ぶと、手元と CI で同じコマンドが動く。CI で失敗した検査は、手元で同じスクリプトを実行して確かめられる
- setup-node が `.node-version` を、setup-bun が `packageManager` を読むことは、同じ手順でセットアップする別のワークフローの実行ログで確かめた
