# lint は oxlint で型情報を使うルールまで実行し、整形は oxfmt で行う

## 状態

有効

## 背景

lint と整形のツールは [006](006-lint-and-format-with-oxc.md) で決めていた。`.oxlintrc.json` は `correctness` のカテゴリを error にしている。このカテゴリには `typescript/no-floating-promises` のような、型情報を使うルールが入っている。`oxlint --rules` はこれらのルールにも有効の印を付ける。しかし、型情報を使うルールを実行する `oxlint-tsgolint` を入れていなかったので、これらのルールは実行されていなかった。

006 に型情報を使うルールの決定を足して、残りを決め直す必要があった。

前提は次のとおりである。

- CI は `package.json` の `lint` のスクリプトをそのまま呼ぶ（[023](023-check-code-and-run-tests-on-github-actions.md)）
- `lint` のスクリプトは、oxlint を呼ぶ前に機能間の import を検査する（[063](063-check-relative-imports-between-features.md)）
- Workers の型（`worker-configuration.d.ts`）は `wrangler types` が作る。このファイルはコミットしていない

## 決めたこと

- lint は oxlint、整形は oxfmt で行う
- oxfmt の `sortTailwindcss` を有効にして、Tailwind のクラスを並べ替える
- 型情報を使うルールも実行する。`oxlint-tsgolint` を依存に入れ、`.oxlintrc.json` の `options.typeAware` を有効にする
- `lint` のスクリプトは `wrangler types` で Workers の型を作ってから oxlint を呼ぶ
- どのルールを有効にするかは [072](072-check-correctness-rules-and-adr-rules-with-lint.md) で決める
- oxfmt で import を並べ替えるかどうかは、この ADR では決めない

## 理由

### 型情報を使うルールを実行する

- 設定を変える前に実行されていたルールは166本だった。`oxlint-tsgolint` を入れて `--type-aware` を付けると181本になった。oxlint の JSON の出力にあるルールの数で確かめた
- `oxlint-tsgolint` を入れていないと、oxlint は型情報を使うルールを実行しないまま成功した
- `options.typeAware` を `.oxlintrc.json` に書くと、`--type-aware` を付けなくても型情報を使うルールが実行された
- 設定を変える前のコードに型情報を使うルールを実行すると、検出は1件だった。テストのテンプレート文字列に `URLSearchParams` を入れている箇所である
- await を付けない R2 の `delete` と、await を付けない Durable Object のメソッドの呼び出しを書いたファイルを一時的に置くと、`typescript/no-floating-promises` が検出した。このファイルは残していない
- oxlint にかかる時間を手元で3回ずつ測った。設定を変える前は0.3秒だった。[072](072-check-correctness-rules-and-adr-rules-with-lint.md) のルールを足し、型情報を使うルールも実行するようにしたあとは0.6秒だった

### `lint` のスクリプトで Workers の型を作る

- `worker-configuration.d.ts` を消して `--type-aware` で実行すると、消す前に出ていた1件が出なくなり、oxlint は成功した
- CI の lint のジョブは `lint` のスクリプトだけを呼ぶ（[023](023-check-code-and-run-tests-on-github-actions.md)）。スクリプトで型を作らないと、CI では型がないまま検出なしで成功すると判断した。CI では試していない
- `worker-configuration.d.ts` を消してから `bun run lint` を実行し、ファイルが作られて oxlint が成功することを確かめた
- 手元で1回測ると、`wrangler types` は0.8秒かかった

### oxlint と oxfmt を使う

- oxlint と oxfmt を選んだ理由と、`sortTailwindcss` について確かめたことは、[006](006-lint-and-format-with-oxc.md) の「理由」にある。今回は確かめ直していない

## 検討したほかの案

### 型情報を使うルールを実行しないままにする

依存が増えず、lint にかかる時間も延びない。`oxlint --rules` で有効の印が付くルールが実行されない状態が残る。await の付け忘れを lint で検出できない。採用しなかった。

### Workers の型を CI のジョブで作る

`lint` のスクリプトは oxlint を呼ぶだけで済む。手元で `worker-configuration.d.ts` がないまま実行すると、検出なしで成功する。CI はスクリプトをそのまま呼ぶと決めている（[023](023-check-code-and-run-tests-on-github-actions.md)）。採用しなかった。

### Biome

[006](006-lint-and-format-with-oxc.md) の「検討したほかの案」にある。今回は比べ直していない。
