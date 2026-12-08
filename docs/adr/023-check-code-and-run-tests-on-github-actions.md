# PR と main のコードを GitHub Actions で検査し、検査にテストを含める

## 状態

有効

## 背景

PR と main への push のたびに、GitHub Actions で lint、整形の確認、型チェック、ビルドを検査している（[018](018-check-code-on-github-actions.md)）。018 を書いた時点では、テストを起動するスクリプトがなかった。その後 `package.json` に `test` のスクリプトができ、Vitest のテストが入った（[009](009-test-with-vitest.md)）。テストは手元で実行しないと動かないので、テストが落ちるコードも main に入りうる。

## 決めたこと

- PR と、main への push のたびに、GitHub Actions でコードを検査する
- 検査するのは lint、整形の確認、型チェック、ビルド、テストの5つ
- 検査は `package.json` のスクリプト（`lint`、`fmt:check`、`typecheck`、`build`、`test`）をそのまま呼ぶ
- PR は5つの検査がすべて通ってからマージする
- bun と Node.js のバージョンは、[010](010-pin-bun-and-node-versions.md) で決めたファイルから読む

## 理由

- GitHub Actions はほかの検査とデプロイですでに使っている
- テストもほかの検査と同じく、スクリプトをそのまま呼ぶ。手元と CI で同じコマンドが動くので、CI で落ちたテストは手元の `bun run test` で確かめられる
- `test` のスクリプトは `vitest` を呼ぶ。`vitest` は手元ではファイルの変更を監視し続け、CI では監視せずに1回で終わる（[Vitest CLI](https://vitest.dev/guide/cli)）。このため CI 用に別のスクリプトは作らない
- 新しく checkout した作業ツリーで `bun install --frozen-lockfile` のあと `bun run test` を実行し、テストが1回で終わって通ることを手元の macOS で確かめた
