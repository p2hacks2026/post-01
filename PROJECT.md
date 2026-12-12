# PROJECT.md

このリポジトリの開発の始め方、技術構成、作業の前提になる情報の場所をまとめる

## 開発の始め方

### 必要な環境

- Node.js: [.node-version](.node-version) に書いたバージョン
- bun: [package.json](package.json) の `packageManager` に書いたバージョン

### セットアップ

```bash
cp .env.example .env
bun install
bun run db:migrate
bun run dev
```

開発サーバーは `.env` の `PORT` で起動する
規定は `http://localhost:8100` になる

## 開発コマンド

| コマンド | 説明 |
| --- | --- |
| `bun run dev` | 開発サーバーを起動する。Worker のコードも手元の workerd で動く |
| `bun run build` | 本番用にビルドする。出力先は `dist/` |
| `bun run typecheck` | Workers の型を生成してから型チェックをする |
| `bun run test` | Vitest でテストをする。Worker のコードは手元の workerd で動く |
| `bun run lint` | [機能間の import](docs/adr/063-check-relative-imports-between-features.md) を検査し、Workers の型を生成してから oxlint を実行する |
| `bun run fmt` | oxfmt で整形する |
| `bun run fmt:check` | 整形されているかを確かめる。ファイルは書き換えない |
| `bun run db:generate` | `worker/db/schema.ts` の定義から、マイグレーションの SQL を `migrations/` に作る |
| `bun run db:migrate` | 手元のデータベースにマイグレーションを適用する |
| `bun run storybook` | Storybook を `http://localhost:6006` で起動する |
| `bun run build:storybook` | Storybook を静的ファイルにビルドする。出力先は `storybook-static/` |

## 情報の場所

| 知りたいこと | 見る場所 |
| --- | --- |
| プロダクトの仕様（機能、画面、デザイン） | [Figma の「UIデザイン」ファイルの「デザイン + 仕様書」ページ](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=75-697)。Figma の MCP サーバーを使って読む |
| プロジェクトの進行（役割分担、相談、決まったこと） | [FigJam のボード](https://www.figma.com/board/zcWuF8OxXjIYknxM7pFWsz/) |
| 技術的な決定とその理由 | `docs/adr/` の ADR |
| デプロイの流れ（環境、Preview、データの分かれ方） | [docs/deployment.md](docs/deployment.md) |
| データの置き場所と構造（D1、Durable Object、R2） | [docs/data.md](docs/data.md) |
| API のルート、応答の型、WebSocket のメッセージ | [docs/api.md](docs/api.md) |
| エージェントが守る決まり | [AGENTS.md](AGENTS.md) |
| ADR の書き方 | [.claude/skills/adr/SKILL.md](.claude/skills/adr/SKILL.md) |
| 大会に提出するアピールシート | [README.md](README.md)。人間が編集する |
| ライセンスとサードパーティの著作権表記 | [LICENSE](LICENSE)、[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) |

## 主要技術

決まったものから、ADR へのリンクと一緒に載せる。

| 層 | 技術 | 決定 |
| --- | --- | --- |
| 実行基盤 | Cloudflare Workers | [001](docs/adr/001-run-on-cloudflare-workers.md) |
| フロントエンドの構成 | Vite + React + TanStack Router の SPA。API と同じ Worker から配信する | [002](docs/adr/002-build-frontend-as-vite-react-spa.md) |
| スタイル | Tailwind CSS | [003](docs/adr/003-style-with-tailwind-css.md) |
| UI の部品 | Base UI の上に自作する | [004](docs/adr/004-build-ui-components-on-base-ui.md) |
| アイコン | Tabler Icons | [025](docs/adr/025-use-tabler-icons.md) |
| アニメーション | lottie-web の軽いビルド。「！」の種類の Lottie を SVG で再生する | [141](docs/adr/141-play-kind-animations-with-lottie-web-light-and-look-up-by-kind-id.md) |
| デザインの確認 | Storybook。画面の stories は、Preview では出しにくい状態がある画面にだけ書く | [027](docs/adr/027-write-screen-stories-only-for-states-hard-to-reproduce.md) |
| lint と整形 | oxlint、oxfmt。型情報を使うルールも実行する | [073](docs/adr/073-lint-with-oxlint-including-type-aware-rules-and-format-with-oxfmt.md) |
| パッケージマネージャー | bun | [007](docs/adr/007-use-bun-as-package-manager.md) |
| API | Hono。フロントエンドからは Hono RPC で呼ぶ | [008](docs/adr/008-build-api-with-hono.md) |
| 入力の検証 | zod。Hono の `validator` から呼ぶ | [042](docs/adr/042-validate-input-with-zod-in-hono-validator.md) |
| 同期 | Durable Objects。発表1つにつき1つ作り、発表の途中で変わる値も保存する | [020](docs/adr/020-sync-with-one-durable-object-per-presentation.md)、[067](docs/adr/067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md) |
| WebSocket | Durable Objects の Hibernation WebSocket API。配信だけに使い、操作は HTTP で送る | [021](docs/adr/021-send-operations-over-http-and-deliver-over-websocket.md) |
| データベース | D1。準備で決まる値と「！」、「！」の文章から取り出した言葉を保存する。Drizzle ORM で読み書きする | [067](docs/adr/067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)、[038](docs/adr/038-use-drizzle-for-d1-and-apply-migrations-with-wrangler.md)、[094](docs/adr/094-store-words-in-d1-and-deliver-them-only-to-presenter.md) |
| 言葉の取り出し | Workers AI の `@cf/google/gemma-4-26b-a4b-it`。「！」が届いたときに、文章からワードクラウドの言葉を取り出す | [093](docs/adr/093-extract-reaction-words-with-workers-ai-when-exclamation-arrives.md) |
| ファイルの保存 | R2。元の PDF とスライドの画像を保存する。画像は Worker を通して返す | [036](docs/adr/036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md) |
| スライドの画像 | PDF.js。PDF を取り込むときに、発表者のブラウザーでページごとの WebP にする | [034](docs/adr/034-deliver-slides-as-per-page-webp-images.md)、[035](docs/adr/035-generate-slide-images-in-presenter-browser-with-pdfjs.md)、[053](docs/adr/053-serve-pdfjs-runtime-files-copied-at-build.md) |
| テスト | Vitest。Worker のコードは workerd の中で動かす | [009](docs/adr/009-test-with-vitest.md) |
| テストの書き方 | テストファイルは対象の隣に `.test` を付けて置く。名前は日本語、`test` で書く。複数のテストで使うヘルパーは、Worker では `worker/test-helpers.ts`、同じ画面ではテストの隣の `test-helpers.ts` に置く | [028](docs/adr/028-name-test-files-after-target-and-place-them-beside-it.md)、[022](docs/adr/022-write-test-names-in-japanese.md)、[029](docs/adr/029-write-tests-with-test-and-import-from-vitest.md)、[030](docs/adr/030-test-branches-boundaries-and-behaviors-worth-noticing.md)、[055](docs/adr/055-put-shared-worker-test-helpers-in-test-helpers-file.md)、[124](docs/adr/124-share-frontend-test-helpers-beside-the-tests.md) |
| バージョンの固定 | bun は `packageManager`、Node.js は `.node-version` | [010](docs/adr/010-pin-bun-and-node-versions.md) |
| フォント | LINE Seed JP。Fontsource のパッケージで取り込み、Worker から配信する | [024](docs/adr/024-self-host-line-seed-jp-with-fontsource.md) |
| デプロイ | GitHub Actions から実行する。PR ごとに Workers Previews で確認用の環境を作る | [016](docs/adr/016-deploy-main-to-production-and-preview-each-pull-request.md)、[017](docs/adr/017-deploy-with-github-actions.md) |
| Storybook の公開 | 別の Worker としてアプリと同じ流れでデプロイする | [032](docs/adr/032-deploy-storybook-as-separate-worker.md) |
