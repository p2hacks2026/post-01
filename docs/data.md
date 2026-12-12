# データの置き場所と構造

発表のデータは D1、Durable Object、R2 の3か所に分けて置く。このページはどこに何を置くか、それぞれの中の形、操作ごとにどこを読み書きするかをまとめる。API のルートと応答の形は [API](api.md) に、環境ごとのリソースの分かれ方は [デプロイの流れ](deployment.md) にある。

## 置き場所

| 置き場所 | 置くもの | 単位 |
| --- | --- | --- |
| D1 | 準備で決まる値（URL の文字列、発表名、発表者名、スライドの枚数、台本）と「！」、「！」の文章から取り出した言葉、コメントへのリアクション | データベースは1つで、発表1つが `presentations` の1行になる |
| Durable Object | 発表の途中で変わる値（状態、現在のスライド、出した中で最大のスライド番号、発表中になった時刻、経過時間を数え始めた時刻、終了した時刻）と、WebSocket の接続 | 発表1つにつき1つ |
| R2 | 元の PDF とスライドの画像 | バケットは1つ |

```mermaid
flowchart LR
  screen["画面"] -- "HTTP（操作と取得）" --> worker["Worker（Hono のルート）"]
  worker -- "読み書き" --> d1[("D1")]
  worker -- "RPC" --> object["Durable Object（発表ごとに1つ）"]
  worker -- "読み書き" --> r2[("R2")]
  object -- "WebSocket（配信）" --> screen
```

- 操作は HTTP で送り、WebSocket は配信だけに使う（[021](adr/021-send-operations-over-http-and-deliver-over-websocket.md)）
- どの操作でも、Worker は最初に URL の文字列で D1 の `presentations` から発表を引く。Durable Object を呼ぶときは、引いた ID を名前にする（[039](adr/039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）
- 発表の途中で変わる値を変える操作では、ルートが Durable Object のメソッドを呼ぶ。メソッドは `await` を挟まずに、確かめる、保存する、配るを続けて行う（[067](adr/067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)）
- Durable Object は D1 を読まない。確かめるのに要る値（スライドの枚数など）は、ルートが D1 から読んで引数で渡す。例外は「！」の文章から言葉を取り出す処理で、Durable Object が D1 の `words` と `exclamation_words` を読み書きする（[096](adr/096-queue-word-extraction-per-presentation-in-durable-object.md)）

## D1

表の定義は `worker/db/schema.ts` に書き、マイグレーションは `migrations/` に置く（[038](adr/038-use-drizzle-for-d1-and-apply-migrations-with-wrangler.md)）。

```mermaid
erDiagram
  presentations ||--o{ exclamations : "presentation_id"
  presentations ||--o{ words : "presentation_id"
  exclamations ||--o{ exclamation_words : "exclamation_id"
  words ||--o{ exclamation_words : "word_id"
  exclamations ||--o{ exclamation_reactions : "exclamation_id"
  presentations {
    text id PK
    text join_code UK
    text presenter_token_hash UK
    integer created_at
    text presentation_name
    text presenter_name
    integer page_count
    text scripts
    integer slides_completed_at
    text slides_version
    text pending_slides_version
    integer pending_page_count
  }
  exclamations {
    text id PK
    text presentation_id
    integer slide_number
    real position_x
    real position_y
    text kind
    text text
    text username
    integer sent_at
  }
  words {
    text id PK
    text presentation_id
    text text
    integer created_at
  }
  exclamation_words {
    text exclamation_id PK
    text word_id PK
    text presentation_id
  }
  exclamation_reactions {
    text exclamation_id PK
    text kind PK
    text audience_id PK
    text presentation_id
  }
```

### `presentations`

発表1つが1行になる。

| 列 | 型 | NULL と既定値 | 中身 |
| --- | --- | --- | --- |
| `id` | text | NOT NULL、主キー | 発表の ID。URL に出さない。Durable Object の名前に使う |
| `join_code` | text | NOT NULL、UNIQUE | 参加リンクの文字列。大文字で、ハイフンを入れずに保存する |
| `presenter_token_hash` | text | NOT NULL、UNIQUE | 発表者用の文字列の SHA-256 のハッシュ |
| `created_at` | integer | NOT NULL | 作った時刻。Unix 時刻のミリ秒 |
| `presentation_name` | text | NOT NULL | 発表名。発表を作るときは、元の PDF のファイル名から末尾の `.pdf` を外した値を入れる |
| `presenter_name` | text | NOT NULL、既定値は `''` | 発表者名。入力していないときは空の文字列 |
| `page_count` | integer | NOT NULL | PDF のページ数。スライドの枚数として使う |
| `scripts` | text | NOT NULL、既定値は `'{}'` | 台本。スライド番号をキーにした JSON |
| `slides_completed_at` | integer | NULL 可 | スライドの画像がそろった時刻。Unix 時刻のミリ秒。そろうまでは NULL |
| `slides_version` | text | NOT NULL | 今の PDF と画像のバージョン。R2 のキーと画像の URL に入れる。PDF を取り込むたびに替わる |
| `pending_slides_version` | text | NULL 可 | PDF を入れ直している間だけ、新しい PDF のバージョンを持つ。入れ直していないときは NULL |
| `pending_page_count` | integer | NULL 可 | PDF を入れ直している間だけ、新しい PDF のページ数を持つ。入れ直していないときは NULL |

- `scripts` の値は `{"1": "1枚目の台本", "3": "3枚目の台本"}` の形である。キーのないスライドは、台本が空として扱う
- スライド1枚の台本は `json_set` を使った1文の `UPDATE` で書く。ほかのスライドの台本は書き換えない
- 空の台本を保存したときは、キーを消さずに空の文字列を入れる
- `presentation_name` の初期値と `page_count` は、発表を作るリクエストのクエリから受け取る（[043](adr/043-receive-pdf-as-request-body-and-metadata-in-query.md)）
- `presentation_name` と `presenter_name` は、準備中のあいだだけ書き換えられる。`presentation_name` は空にできない（[136](adr/136-allow-positionless-exclamations-with-paired-position-columns.md)）
- `slides_completed_at` が NULL の発表は、画像を保存するルートと完了のルートからだけ引ける。発表を引く関数（`worker/db/presentations.ts`）が NULL の行を返さない（[082](adr/082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)）
- バージョンは16バイトの乱数を base64url で書いた22文字である（[081](adr/081-put-slides-version-in-r2-keys-and-image-urls.md)）
- PDF の入れ直しを完了すると、1文の `UPDATE` で `slides_version` と `page_count` を入れ直している値に替え、新しいページ数を超える番号の台本を消し、入れ直している間の2列を NULL に戻す（[083](adr/083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）

### `exclamations`

「！」1件が1行になる。

| 列 | 型 | NULL と既定値 | 中身 |
| --- | --- | --- | --- |
| `id` | text | NOT NULL、主キー | 「！」の ID。16バイトの乱数を base64url で書いた22文字 |
| `presentation_id` | text | NOT NULL | 発表の ID |
| `slide_number` | integer | NOT NULL | スライド番号。1から数える。位置のない「！」は、受け付けたときに発表者が出していたスライド |
| `position_x` | real | NULL 可 | スライド上の位置の横の座標。左端を0、右端を1とする割合。位置のない「！」は NULL |
| `position_y` | real | NULL 可 | スライド上の位置の縦の座標。上端を0、下端を1とする割合。位置のない「！」は NULL |
| `kind` | text | NOT NULL | 種類の ID。定義は `shared/exclamation-kinds.ts` にある |
| `text` | text | NULL 可 | 文章。文章がないときは NULL |
| `username` | text | NULL 可 | ユーザーネーム。空のときは NULL |
| `sent_at` | integer | NOT NULL | サーバーが受け取った時刻。Unix 時刻のミリ秒 |

- `position_x` と `position_y` は CHECK 制約 `exclamations_position_pair` で揃える。両方が NULL か、両方に値があるかのどちらかになる（[136](adr/136-allow-positionless-exclamations-with-paired-position-columns.md)）
- `(presentation_id, sent_at)` に索引を付ける。発表ごとに、送信時刻の古い順で一覧を引くために使う
- `presentation_id` に外部キーの制約は付けない（[136](adr/136-allow-positionless-exclamations-with-paired-position-columns.md)）
- `kind` に CHECK 制約は付けない。受け付ける種類は、ルートが `shared/exclamation-kinds.ts` の定義で確かめる

### `words`

「！」の文章から取り出した言葉1つが1行になる。同じ反応の言葉は、発表の中で1行にまとめる（[094](adr/094-store-words-in-d1-and-deliver-them-only-to-presenter.md)）。

| 列 | 型 | NULL と既定値 | 中身 |
| --- | --- | --- | --- |
| `id` | text | NOT NULL、主キー | 言葉の ID。16バイトの乱数を base64url で書いた22文字。マイグレーションで足した行は32文字の16進数 |
| `presentation_id` | text | NOT NULL | 発表の ID |
| `text` | text | NOT NULL | 言葉の表記。最初に保存したときの表記で、全角英数字と半角カナの幅は揃えてある。マイグレーションで足した行は、前後の半角空白だけを除いた文章で、幅は揃えていない |
| `created_at` | integer | NOT NULL | 足した時刻。Unix 時刻のミリ秒 |

- `(presentation_id, text)` に UNIQUE の索引を付ける。同じ表記の言葉を足そうとしたときは、すでにある行を使う
- 言葉の一覧は `rowid` の順、つまり足した順に引く。1回の `INSERT` で足した言葉は `created_at` が同じになるためである

### `exclamation_words`

「！」と、その文章から取り出した言葉の対応1つが1行になる。

| 列 | 型 | NULL と既定値 | 中身 |
| --- | --- | --- | --- |
| `exclamation_id` | text | NOT NULL、主キーの1つ目 | 「！」の ID |
| `word_id` | text | NOT NULL、主キーの2つ目 | 言葉の ID |
| `presentation_id` | text | NOT NULL | 発表の ID |

- 主キーが `(exclamation_id, word_id)` なので、1つの「！」に同じ言葉は1行だけ付く
- `presentation_id` に索引を付ける。発表ごとに対応を引くときと、言葉ごとに件数を数えるときに使う。`word_id` には索引がないので、件数は発表で絞ってから `word_id` ごとに数え、`words` に結合する
- どの列にも外部キーの制約は付けない
- 言葉を取り出し終える前の「！」と、文章のない「！」には行がない
- 1つの「！」の言葉は、この表の `rowid` の順、つまり保存したときに選んだ順に引く。WebSocket で配る言葉と同じ順になる

### `exclamation_reactions`

コメントに付いたリアクション1つが1行になる（[147](adr/147-require-audience-cookie-to-send-and-issue-it-when-getting-presentation.md)）。

| 列 | 型 | NULL と既定値 | 中身 |
| --- | --- | --- | --- |
| `exclamation_id` | text | NOT NULL、主キーの1つ目 | リアクションを付けたコメント（文章のある「！」）の ID |
| `kind` | text | NOT NULL、主キーの2つ目 | 種類の ID。定義は `shared/exclamation-kinds.ts` にある |
| `audience_id` | text | NOT NULL、主キーの3つ目 | 付けた本人の ID。cookie で発行した22文字の base64url |
| `presentation_id` | text | NOT NULL | 発表の ID |

- 主キーが `(exclamation_id, kind, audience_id)` なので、1つのコメントの1つの種類につき、1人1行だけ付く
- `presentation_id` に索引を付ける。一覧で、発表のすべてのリアクションを引くときに使う
- 件数は列に持たず、要るたびに行を数える
- どの列にも外部キーの制約は付けず、`kind` に CHECK 制約も付けない

## Durable Object

クラスは `Presentation`（`worker/durable-objects/presentation.ts`）で、ストレージが SQLite のクラスである（[020](adr/020-sync-with-one-durable-object-per-presentation.md)）。発表1つにつき1つ作り、名前は `presentations` の `id` にする。

Durable Object が持つのは、ストレージの表1つと、つないでいる WebSocket である。メモリには値を置かない。Hibernation のあとは、メモリの値が残らないためである。例外は、言葉を取り出すのを待っているコメントの列である。どのコメントもルートからの呼び出しが終わらずに待っているので、その間 Durable Object は止まらない（[096](adr/096-queue-word-extraction-per-presentation-in-durable-object.md)）。

### 表 `progress`

発表の途中で変わる値を、1行に JSON で持つ。

```sql
CREATE TABLE IF NOT EXISTS progress (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  value TEXT NOT NULL
);
```

`value` の JSON のキーは次のとおりである。名前は `shared/` の型に合わせて camelCase にする。

| キー | 型 | 行がないときの値 | 中身 |
| --- | --- | --- | --- |
| `state` | 文字列 | `"preparing"` | 発表の状態。`"preparing"`、`"presenting"`、`"ended"` のどれか |
| `currentSlide` | 数値か null | null | 現在のスライドの番号。準備に戻したあとと終了のあとは、最後に出していたスライドの番号が残る |
| `maxShownSlide` | 数値 | 0 | 発表者が出した中で最大のスライド番号。1からこの番号までを、出したスライドとして扱う |
| `startedAt` | 数値か null | null | 最後に発表中になった時刻。Unix 時刻のミリ秒。一度開始した発表では、準備中でも値が入る |
| `timerStartedAt` | 数値か null | null | 経過時間を最後に数え始めた時刻。Unix 時刻のミリ秒。経過時間が止まっているときは null |
| `endedAt` | 数値か null | null | 終了した時刻。Unix 時刻のミリ秒。値が入るのは終了している間だけ |

- 行は発表を開始する操作のときに初めて作られる。それまでは行がなく、準備中として扱う
- キーと値の API（`ctx.storage.kv`）は使わない。この API で保存した値は、SQL からも Data Studio からも読めない
- キーを足すときは、足りないキーをコードの既定値で補う。Durable Object ごとに表の定義を変える必要はない

### 値を変える操作

| 操作 | 確かめること | 書くキー | 配るメッセージ |
| --- | --- | --- | --- |
| 開始する | 準備中で、一度も開始していない（`startedAt` が null） | `state`、`currentSlide`（1にする）、`maxShownSlide`（1にする）、`startedAt` | `state_changed` |
| 準備に戻す | 発表中である | `state` | `state_changed` |
| 発表に戻す | 一度開始した準備中（`startedAt` が null でない）か、終了である | `state`、`startedAt`（今にする）、`timerStartedAt`（null にする）、`endedAt`（null にする） | `state_changed`、`timer_changed`（発表者用 URL の接続にだけ） |
| 終了する | 発表中である | `state`、`endedAt` | `state_changed` |
| スライドを切り替える | 発表中で、切り替える先がスライドの枚数以下である | `currentSlide`、`maxShownSlide` | `current_slide_changed` |
| 経過時間を始める | 発表中で、経過時間が止まっている | `timerStartedAt` | `timer_changed`（発表者用 URL の接続にだけ） |
| 経過時間を0:00に戻す | 発表中である | `timerStartedAt`（null にする） | `timer_changed`（発表者用 URL の接続にだけ） |
| 入れ直した PDF の枚数に収める | なし | `currentSlide` と `maxShownSlide`（新しい枚数を超えていれば、新しい枚数にする） | なし |

- 経過時間を始めた時刻は、ルートが1回だけ作ってメソッドに渡し、応答にも同じ値を使う（[066](adr/066-reject-starting-running-timer-and-deliver-timer-changed-only-to-presenter.md)）
- 終了しても、準備に戻しても、`timerStartedAt` は消さない。発表に戻すと null にする（[111](adr/111-add-prepare-and-resume-and-reject-operations-in-other-states-with-invalid-state.md)）
- 準備に戻しても、`currentSlide` と `maxShownSlide` は消さない。発表に戻す操作は、残っている値から続ける
- 入れ直した PDF の枚数に収める操作は、入れ直しを完了するルートが呼ぶ（[114](adr/114-reject-pdf-replacement-after-exclamations-arrive-and-fit-slides-to-new-page-count.md)）

「！」の時間の表示に使う起点は、`timerStartedAt` が null でなければ `timerStartedAt`、null なら `startedAt` である。発表に戻す操作がどちらも書き直すので、発表に戻る前の「！」は起点より前になる（[139](adr/139-return-all-exclamations-with-reaction-counts-and-my-reactions-only-to-audience.md)）。

### WebSocket の接続

接続は Hibernation WebSocket API で受け、ランタイムが持つ（[021](adr/021-send-operations-over-http-and-deliver-over-websocket.md)）。接続には、つないだルートの種類（`presenter`、`screen`、`join`）を tags で付ける（[049](adr/049-pass-connection-kind-in-header-and-keep-it-in-websocket-tags.md)）。配るときは、メソッド `broadcast` が `ctx.getWebSockets()` で接続を取り出して送る。種類を渡したときは、その種類の接続にだけ送る。つないだ直後には、表 `progress` から読んだ今の状態をその接続に送る。

### 中身の見方

| 場面 | 見方 |
| --- | --- |
| テスト | `cloudflare:test` の `runInDurableObject` に渡した関数の中で、`state.storage.sql.exec("SELECT * FROM progress")` を呼ぶ |
| 手元の開発サーバー | `.wrangler/state/v3/do/prex-Presentation/` の下の `.sqlite` のファイルを `sqlite3` で開く。ファイル名は Durable Object の ID で、名前との対応は中の `__miniflare_do_name` の表にある |
| 本番 | Cloudflare のダッシュボードの Data Studio で、名前に発表の ID を指定して開く（[Data Studio](https://developers.cloudflare.com/durable-objects/observability/data-studio/)）。試してはいない |
| どの環境でも | 発表を引くルートの応答と、つないだ直後のメッセージに、表の値が出る |

## R2

| 置くもの | キー | 配信する URL |
| --- | --- | --- |
| 元の PDF | `pdfs/<発表の ID>/<バージョン>.pdf` | なし。配信しない |
| 一覧用の画像（長辺320px） | `slides/<参加リンクの文字列>/<バージョン>/<スライド番号>/thumbnail.webp` | `/api/slide-images/<参加リンクの文字列>/<バージョン>/<スライド番号>/thumbnail.webp` |
| 表示用の画像（長辺1920px） | `slides/<参加リンクの文字列>/<バージョン>/<スライド番号>/image.webp` | `/api/slide-images/<参加リンクの文字列>/<バージョン>/<スライド番号>/image.webp` |

- 参加リンクの文字列は D1 に保存している形（大文字で、ハイフンなし）で使う
- 画像を返すルートは、URL のパスから先頭の `/api/slide-images/` を除き、残りの前に `slides/` を付けたものをキーにして、R2 から読む。このルートから `pdfs/` の下は読めない
- バージョンは `presentations` の `slides_version` か `pending_slides_version` の値である。キーは `id`、`join_code`、バージョンから作る（[081](adr/081-put-slides-version-in-r2-keys-and-image-urls.md)）
- 前のバージョンの PDF と画像は、PDF を入れ直したあとも消さない（[083](adr/083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）
- 元の PDF は `Content-Type` を `application/pdf` にして保存する。ほかのメタデータは付けない
- 画像は `Content-Type` を `image/webp` にして保存する。ほかのメタデータは付けない
- 画像の形式と大きさは [034](adr/034-deliver-slides-as-per-page-webp-images.md) に、保存先と返し方は [036](adr/036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md) にある

## 操作の流れ

### 発表を作る

```mermaid
sequenceDiagram
  participant S as 操作する画面
  participant W as Worker のルート
  participant R as R2
  participant D as D1
  S->>W: POST /api/presentations（本文は PDF）
  Note over W: ヘッダーとクエリを確かめ、発表の ID とバージョンを作る
  W->>R: pdfs/<発表の ID>/<バージョン>.pdf に保存する
  W->>D: presentations に行を作る
  W-->>S: 201
```

- PDF を R2 に保存してから、D1 に行を作る（[054](adr/054-store-pdf-in-r2-before-creating-row-in-d1.md)）
- R2 への保存に失敗したときは、D1 に行を作らずに500を返す
- D1 に行を作れなかったときは、保存した PDF を R2 から消して500を返す
- 作った行の `slides_completed_at` は NULL である。画像がそろうまで、発表はほかのルートから引けない

### スライドの画像を保存する

```mermaid
sequenceDiagram
  participant S as 操作する画面
  participant W as Worker のルート
  participant R as R2
  participant D as D1
  loop ページごと
    S->>W: PUT /api/presenter/:presenterToken/slides/:slideNumber/images
    W->>D: 発表を引く（画像がそろう前の発表も引く）
    W->>R: slides/<参加リンクの文字列>/<バージョン>/<スライド番号>/ に2枚を保存する
    W-->>S: 204
  end
  S->>W: POST /api/presenter/:presenterToken/slides/complete
  W->>R: slides/<参加リンクの文字列>/<バージョン>/ のキーを list で読む
  W->>D: slides_completed_at を書く
  W-->>S: 204
```

- 2枚のどちらかの保存に失敗したときは、500を返す。保存できた画像は消さない。同じスライドを送り直すと上書きする
- 取り込みを途中でやめた発表の行、PDF、画像は消さない。`slides_completed_at` が NULL のままなので、画面からは引けない
- `list` は1回で最大1000件を返すので、`cursor` で続きを読む

### PDF を入れ直す

```mermaid
sequenceDiagram
  participant S as 操作する画面
  participant W as Worker のルート
  participant R as R2
  participant D as D1
  participant O as Durable Object
  participant A as つないでいる画面
  S->>W: PUT /api/presenter/:presenterToken/pdf（本文は PDF）
  W->>O: 準備中かを読む
  W->>D: 「！」が届いていないかを読む
  Note over W: 新しいバージョンを作る
  W->>R: pdfs/<発表の ID>/<新しいバージョン>.pdf に保存する
  W->>D: pending_slides_version と pending_page_count を書く
  W-->>S: 204
  loop ページごと
    S->>W: PUT /api/presenter/:presenterToken/slides/:slideNumber/images
    W->>R: slides/<参加リンクの文字列>/<新しいバージョン>/<スライド番号>/ に2枚を保存する
    W-->>S: 204
  end
  S->>W: POST /api/presenter/:presenterToken/slides/complete
  W->>R: slides/<参加リンクの文字列>/<新しいバージョン>/ のキーを list で読む
  W->>D: 1文の UPDATE で新しいバージョンとページ数に切り替える
  W->>O: 現在のスライドと出した範囲を新しい枚数に収める
  W->>O: 配信を頼む
  O-->>A: slides_changed
  W-->>S: 204
```

- 切り替えるまでは、発表を引くルートは前のバージョンとページ数を返す。途中でやめると、前のスライドと台本が残る
- 切り替えの `UPDATE` の条件には、画像を確かめたバージョンを入れる。確かめている間に別の PDF で入れ直していたら、切り替えずに409を返す
- 入れ直している途中にもう一度入れ直すと、入れ直しているバージョンとページ数を後の値で上書きする
- 発表名は変えない（[136](adr/136-allow-positionless-exclamations-with-paired-position-columns.md)）
- 「！」が1件でも届いた発表では、PDF を保存せずに409を返す（[114](adr/114-reject-pdf-replacement-after-exclamations-arrive-and-fit-slides-to-new-page-count.md)）

### 発表の途中で変わる値を変える

スライドを切り替える操作の例である。開始、終了、準備に戻す操作、発表に戻す操作、経過時間の操作も、呼ぶメソッドが違うだけで同じ流れになる。

```mermaid
sequenceDiagram
  participant S as 操作する画面
  participant W as Worker のルート
  participant D as D1
  participant O as Durable Object
  participant A as つないでいる画面
  S->>W: PUT /api/presenter/:presenterToken/current-slide
  W->>D: 発表を引く（ID、スライドの枚数）
  W->>O: メソッドを呼ぶ（切り替える先、スライドの枚数）
  Note over O: 確かめる、保存する、配る
  O-->>A: current_slide_changed
  O-->>W: 結果
  W-->>S: 200
```

### WebSocket でつなぐ

```mermaid
sequenceDiagram
  participant S as つなぐ画面
  participant W as Worker のルート
  participant D as D1
  participant O as Durable Object
  S->>W: GET /api/join/:joinCode/ws
  W->>D: 発表を引く（ID）
  W->>O: リクエストを渡す
  Note over O: 表 progress を読む
  O-->>S: 今の状態
```

URL の文字列に当たる発表が D1 にないときは、Durable Object を呼ばずに404を返す。

### 「！」を送る

```mermaid
sequenceDiagram
  participant S as 操作する画面
  participant W as Worker のルート
  participant D as D1
  participant O as Durable Object
  participant A as つないでいる画面
  participant AI as Workers AI
  S->>W: POST /api/join/:joinCode/exclamations
  W->>D: 発表を引く（ID）
  W->>O: 今の値を読む
  O-->>W: 状態、いまのスライド、出した中で最大のスライド番号
  W->>D: exclamations に保存する
  W->>O: 配信を頼む
  O-->>A: exclamation_added
  W-->>S: 201
  Note over W: ここから先は文章付きの「！」だけ。応答のあとで waitUntil の中で行う
  W->>O: 言葉の取り出しを頼む
  Note over O: AI の呼び出しは1本の列。待つ間に届いたコメントは次の呼び出しでまとめて渡す
  O->>D: 件数の多い言葉を100個まで読む
  O->>AI: 言葉を取り出す（Workers AI）
  AI-->>O: コメントごとの言葉と番号
  O->>D: words と exclamation_words に保存する
  O-->>A: exclamation_words_added（発表者用の接続だけ）
  O-->>W: 終わる
```

状態を確かめる場所（Durable Object）と保存する場所（D1）が分かれている。台本の保存も同じ形で、Durable Object で準備中であることを確かめてから、D1 に書く。「！」の確かめ方は [137](adr/137-put-current-slide-into-positionless-exclamations.md) にある。

- 位置のない「！」は、スライド番号を送らない。ルートがいまのスライドの番号を入れる
- 発表中でないときは409を、位置のある「！」のスライド番号が出した中で最大のスライド番号を超えるときは404を返す。どちらのときも保存も配信もしない
- 出した中で最大のスライド番号はスライドの枚数を超えないので、スライドの枚数は読まない
- ID と送信時刻はルートで1回だけ作り、保存、配信、応答に同じ値を使う
- 確かめてから保存するまでの間に発表が終了しても、その「！」は保存して配る
- 言葉の取り出し方と、AI が失敗したときの扱いは [093](adr/093-extract-reaction-words-with-workers-ai-when-exclamation-arrives.md) に、呼び出しを列にしてまとめる決まりと一覧の上限は [096](adr/096-queue-word-extraction-per-presentation-in-durable-object.md) にある

### コメントにリアクションを付ける、外す

```mermaid
sequenceDiagram
  participant S as 操作する画面
  participant W as Worker のルート
  participant D as D1
  participant O as Durable Object
  participant A as つないでいる画面
  S->>W: PUT か DELETE …/exclamations/:exclamationId/reactions/:kind（cookie に本人の ID）
  W->>D: 発表を引く（ID）
  W->>O: 今の値を読む
  O-->>W: 状態
  W->>D: 発表の ID と「！」の ID で、文章のある「！」を引く
  W->>D: exclamation_reactions に書くか消す
  Note over W: 行が変わらなければ、ここで204を返す
  W->>D: そのコメントの行を種類ごとに数える
  W->>O: 配信を頼む
  O-->>A: exclamation_reactions_changed（発表者用と参加リンクの接続）
  W-->>S: 204
```

決まりは [147](adr/147-require-audience-cookie-to-send-and-issue-it-when-getting-presentation.md) にある。

- cookie に本人の ID がないか形が違うときは、ルートが新しい ID を作り、応答の `Set-Cookie` で返す
- 発表中でないときは409を、付けられるコメントがないときは404を返す。どちらのときも書かず、配らない
- 書くのは `INSERT ... ON CONFLICT DO NOTHING`、消すのは `DELETE` で、変わった行数で配るかどうかを決める
- 確かめてから書くまでの間に発表が終了しても、書いて配る
- 同時に付けると、数える順と配る順が前後して、古い件数があとに届くことがある。次の変化で直るので備えない

## 操作ごとの読み書き

どの操作も最初に URL の文字列で D1 の `presentations` を引く。表の D1 の欄にはそれ以外の読み書きを書く。

| 操作 | D1 | Durable Object | R2 |
| --- | --- | --- | --- |
| 発表を作る | `presentation_name`、`page_count` を書く | 呼ばない | `pdfs/` に書く |
| スライドの画像を保存する | `page_count`、`slides_completed_at`、`slides_version`、`pending_slides_version`、`pending_page_count` を読む | 呼ばない | `slides/` に書く |
| 画像がそろったことを記録する | 画像を保存するときと同じ列を読む。`slides_completed_at` を書く。入れ直しのときは `slides_version`、`page_count`、`scripts`、入れ直している間の2列を書く | 入れ直しのときだけ配信を頼む | `slides/` のキーを読む |
| PDF を入れ直す | `pending_slides_version`、`pending_page_count` を書く | 準備中かを読む | `pdfs/` に書く |
| 台本を保存する | `page_count` を読み、`scripts` を書く | 準備中かを読む | |
| 発表名と発表者名を保存する | `presentation_name`、`presenter_name` を書く | 準備中かを読む | |
| 発表を引く | `page_count`、`slides_version` を読む。発表者用と聴取者用のときは `presentation_name`、`presenter_name` も読む。発表者用のときは `scripts` も読む | `state`、`currentSlide`、`maxShownSlide` を読む。発表者用と聴取者用のときは `startedAt` と `endedAt` も読む | |
| WebSocket でつなぐ | | 接続を渡す。今の状態を送る | |
| 開始する | | `state`、`currentSlide`、`maxShownSlide`、`startedAt` を書く | |
| 終了する | | `state`、`endedAt` を書く | |
| スライドを切り替える | `page_count` を読む | `currentSlide`、`maxShownSlide` を書く | |
| 経過時間を始める、0:00に戻す | | `timerStartedAt` を書く | |
| 経過時間の状態を取る | | `timerStartedAt` を読む | |
| 「！」を送る | `exclamations` に書く。文章付きのときは、応答のあとで Durable Object が `words` と `exclamation_words` を読み、両方に書く | `state`、`currentSlide`、`maxShownSlide` を読む。配信する。文章付きのときは言葉の取り出しを頼む | |
| 「！」の一覧を返す | `exclamations`、`exclamation_words`、`words`、`exclamation_reactions` を読む | `startedAt`、`timerStartedAt` を読む | |
| コメントにリアクションを付ける、外す | `exclamations` を読む。`exclamation_reactions` に書くか消し、変わったときはそのコメントの行を数える | `state` を読む。変わったときは配信する | |
| スライドの画像を返す | | 呼ばない | `slides/` から読む |

## Preview でのデータの分かれ方

Preview では D1 と R2 をすべての PR で共有し、Durable Object は PR ごとに分かれる（[デプロイの流れ](deployment.md)）。発表の途中で変わる値は Durable Object にあるので、ある PR の Preview で開始した発表を別の PR の Preview で開くと、準備中として扱われる。Preview が消されると、その Preview の Durable Object の値も消える。

## 関係する決定

- [同期には Durable Objects を使い、発表1つにつき Durable Object を1つ作る](adr/020-sync-with-one-durable-object-per-presentation.md)
- [操作は HTTP で送り、WebSocket は Hibernation API で書いて配信だけに使う](adr/021-send-operations-over-http-and-deliver-over-websocket.md)
- [スライドはページごとの WebP の画像で配信し、PDF は配信しない](adr/034-deliver-slides-as-per-page-webp-images.md)
- [PDF と画像は R2 に保存し、画像は Worker を通して返す](adr/036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)
- [D1 は Drizzle ORM で読み書きし、マイグレーションは drizzle-kit で作って Wrangler で適用する](adr/038-use-drizzle-for-d1-and-apply-migrations-with-wrangler.md)
- [発表は URL に出さない ID で識別し、3種類の URL の文字列から D1 でその ID を引く](adr/039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)
- [PDF はリクエストの本文そのもので受け取り、ファイル名とページ数はクエリで受け取る](adr/043-receive-pdf-as-request-body-and-metadata-in-query.md)
- [発表の途中で変わる値と終了した時刻は Durable Object に保存し、準備で決まる値と「！」は D1 に保存する](adr/067-store-values-that-change-during-presentation-and-end-time-in-durable-object.md)
- [開始の時刻は最後に発表中になった時刻にし、発表者用と聴取者用の発表を引く応答で終了の時刻と一緒に返し、`snapshot` と `state_changed` でも配る](adr/128-deliver-last-presenting-time-in-snapshot-and-state-changed-and-return-it-with-end-time-in-presenter-and-audience-presentation.md)
- [D1 の `exclamations` の位置の列に NULL を許し、2つの列を CHECK 制約で揃える](adr/136-allow-positionless-exclamations-with-paired-position-columns.md)
- [R2 のキーと画像の URL に、PDF を取り込むたびに作るバージョンの文字列を入れる](adr/081-put-slides-version-in-r2-keys-and-image-urls.md)
- [発表を作るときは PDF を R2 に保存してから D1 に行を作り、行を作れなかったら PDF を消す](adr/054-store-pdf-in-r2-before-creating-row-in-d1.md)
- [位置のない「！」のスライド番号はサーバーが発表者のいまのスライドで決め、位置のある「！」は出した中で最大のスライド番号で確かめる](adr/137-put-current-slide-into-positionless-exclamations.md)
- [Durable Object の値を変えるメソッドは操作ごとに1つ置き、同期で確かめる、保存する、配るを行って結果を値で返す](adr/061-change-durable-object-values-with-one-sync-method-per-operation.md)
- [準備に戻す操作と発表に戻す操作を足し、状態を変える操作は受け付ける状態でないとき409と `invalid_state` で断る](adr/111-add-prepare-and-resume-and-reject-operations-in-other-states-with-invalid-state.md)
- [スライドの画像は1枚ずつフォームで受け取り、置くバージョンの全ページがそろってから発表に使う](adr/082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)
- [PDF の入れ直しでは、新しいバージョンに PDF と画像を置き、全ページがそろったときに1文の UPDATE で切り替える](adr/083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)
- [聴取者はサーバーが cookie で発行する乱数で見分け、送る操作は cookie がなければ断る。コメントへのリアクションは D1 に1人1行で保存して、変わったときに件数を配る](adr/147-require-audience-cookie-to-send-and-issue-it-when-getting-presentation.md)
- [「！」が届いた発表では PDF の入れ直しを断り、入れ直しを終えたら現在のスライドと出した範囲を新しい枚数に収める](adr/114-reject-pdf-replacement-after-exclamations-arrive-and-fit-slides-to-new-page-count.md)
- [動いている経過時間を始める操作は409で断り、`timer_changed` は発表者用 URL の接続にだけ配る](adr/066-reject-starting-running-timer-and-deliver-timer-changed-only-to-presenter.md)
