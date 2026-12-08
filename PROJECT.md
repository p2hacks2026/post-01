# PROJECT.md

このリポジトリの技術構成と、作業の前提になる情報の場所をまとめる。プロダクトの仕様は Figma にあり、ここには書かない。

## 情報の場所

| 知りたいこと | 見る場所 |
| --- | --- |
| プロダクトの仕様（機能、画面、デザイン） | [Figma の「UIデザイン」ファイルの「デザイン + 仕様書」ページ](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=75-697)。Figma の MCP サーバーを使って読む |
| プロジェクトの進行（役割分担、相談、決まったこと） | [FigJam のボード](https://www.figma.com/board/zcWuF8OxXjIYknxM7pFWsz/) |
| 技術的な決定とその理由 | `docs/adr/` の ADR |
| エージェントが守る決まり | [AGENTS.md](AGENTS.md) |
| ADR の書き方 | [.claude/skills/adr/SKILL.md](.claude/skills/adr/SKILL.md) |
| 大会に提出するアピールシート | [README.md](README.md)。人間が編集する |

## 主要技術

決まったものから、ADR へのリンクと一緒に載せる。

| 層 | 技術 | 決定 |
| --- | --- | --- |
| 実行基盤 | Cloudflare Workers | [001](docs/adr/001-run-on-cloudflare-workers.md) |
| フロントエンドの構成 | Vite + React + TanStack Router の SPA。API と同じ Worker から配信する | [002](docs/adr/002-build-frontend-as-vite-react-spa.md) |
| スタイル | Tailwind CSS | [003](docs/adr/003-style-with-tailwind-css.md) |
| UI の部品 | Base UI の上に自作する | [004](docs/adr/004-build-ui-components-on-base-ui.md) |
| デザインの確認 | Storybook | [005](docs/adr/005-review-ui-with-storybook.md) |
| lint と整形 | oxlint、oxfmt | [006](docs/adr/006-lint-and-format-with-oxc.md) |
| パッケージマネージャー | bun | [007](docs/adr/007-use-bun-as-package-manager.md) |
| API | Hono。フロントエンドからは Hono RPC で呼ぶ | [008](docs/adr/008-build-api-with-hono.md) |
| テスト | Vitest。Worker のコードは workerd の中で動かす | [009](docs/adr/009-test-with-vitest.md) |
| バージョンの固定 | bun は `packageManager`、Node.js は `.node-version` | [010](docs/adr/010-pin-bun-and-node-versions.md) |
