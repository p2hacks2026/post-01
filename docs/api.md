# API

API は Hono で書き、すべてのルートを `/api` の下に置く（[008](adr/008-build-api-with-hono.md)）。フロントエンドは Hono RPC で呼び、入力と応答の型を `worker/index.ts` の `AppType` から推論する。このページはルート、応答の型、WebSocket のメッセージの一覧である。データの置き場所と、操作ごとにどこを読み書きするかは [データの置き場所と構造](data.md) にある。

ルートのコードは `worker/routes/` に、応答とメッセージの型は `shared/` にある。ルートや型を変えたときは、このページも直す。

## 共通の決まり

### URL の文字列

| パスの引数 | 中身 |
| --- | --- |
| `:presenterToken` | 発表者用の文字列。22文字 |
| `:joinCode` | 参加リンクの文字列。6文字。大文字と小文字、ハイフンの有無を区別しない |

- ルートは URL の種類ごとに `presenter`、`screen`、`join` に分ける。発表者だけができる操作は `/api/presenter/:presenterToken` の下に置く（[040](adr/040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）
- 発表者用のパスに参加リンクの文字列を渡したときと、その逆のときは、発表が見つからないものとして扱う（[039](adr/039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）

### 画像がそろう前の発表

発表を作ってから、全ページの画像を保存して完了を送るまでの発表は、画像の保存（`PUT …/slides/:slideNumber/images`）と完了（`POST …/slides/complete`）のルートからだけ引ける。ほかのルートでは、発表が見つからないものとして扱う（[082](adr/082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)）。

画面が PDF を取り込む流れは次のとおりである。

1. `POST /api/presentations` で PDF を送り、発表を作る
2. ページごとに `PUT …/slides/:slideNumber/images` で一覧用と表示用の画像を送る
3. 全ページを送ったら `POST …/slides/complete` を送る。204が返ったら、発表者用 URL へ移る

### PDF の入れ直し

準備中の発表の PDF を入れ直す流れは次のとおりである（[083](adr/083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。「！」が1件でも届いた発表では、入れ直せない（[114](adr/114-reject-pdf-replacement-after-exclamations-arrive-and-fit-slides-to-new-page-count.md)）。

1. `PUT …/pdf` で PDF を送る。204が返る
2. ページごとに `PUT …/slides/:slideNumber/images` で、新しい PDF の画像を送る
3. 全ページを送ったら `POST …/slides/complete` を送る。204が返ったら、`GET …` で発表を引き直す

完了するまでは、発表を引くルートは入れ直す前のスライドを返す。途中でやめると、入れ直す前のスライドと台本がそのまま残る。完了すると、画像の URL が新しいバージョンのものに替わり、新しいページ数を超える番号の台本が消える。

### 失敗の応答

失敗はステータスコードと `{ "error": "<コード>" }` の JSON で返す（[149](adr/149-return-too-many-requests-when-audience-exceeds-rate-limit.md)）。コードの型は `shared/api-error.ts` にある。

| ステータスコード | コード | 場面 |
| --- | --- | --- |
| 400 | `invalid_input` | 入力が正しくない |
| 404 | `presentation_not_found` | 発表が見つからない |
| 404 | `slide_not_found` | スライド番号がスライドの枚数を超えている。「！」のスライド番号が、発表者が出した中で最大のスライド番号を超えている。パスのスライド番号が1以上の整数でない |
| 404 | `slide_image_not_found` | 画像が見つからない |
| 404 | `comment_not_found` | リアクションを付ける・外すコメントが見つからない。ない ID の「！」、別の発表の「！」、文章のない「！」 |
| 404 | `not_found` | ルートがない |
| 409 | `invalid_state` | 発表の状態が操作と合わない |
| 413 | `file_too_large` | ファイルが上限を超えている |
| 415 | `unsupported_file_type` | ファイルの形式が違う |
| 426 | `upgrade_required` | WebSocket のルートに `Upgrade` ヘッダーがない |
| 429 | `too_many_requests` | 聴取者が、時間枠の中で送れる回数を超えた |
| 500 | `internal_error` | 処理の途中で例外が起きた |

どのルートも500と `internal_error` を返すことがある。下の一覧の「失敗」の欄には書かない。

## ルートの一覧

### 発表を作る

| メソッドとパス | すること | 入力 | 成功 | 失敗 |
| --- | --- | --- | --- | --- |
| `POST /api/presentations` | PDF を受け取り、準備中の発表を作る | クエリの `filename`（元のファイル名。末尾の `.pdf` を外して発表名にする）と `pageCount`（ページ数。1以上の整数）。本文は PDF そのもの。`Content-Type` は `application/pdf` | 201、`CreatedPresentation` | 400 `invalid_input`、413 `file_too_large`、415 `unsupported_file_type` |

- PDF の大きさは `Content-Length` で確かめる。上限は100MBで、値は `shared/limits.ts` の `PDF_MAX_BYTES` にある
- `Content-Length` がないときと0のときは、400と `invalid_input` を返す（[043](adr/043-receive-pdf-as-request-body-and-metadata-in-query.md)）

### 発表者用

パスはどれも `/api/presenter/:presenterToken` で始まる。表ではこの部分を `…` と書く。どのルートも発表が見つからないときは404と `presentation_not_found` を返す。

| メソッドとパス | すること | 入力 | 成功 | そのほかの失敗 |
| --- | --- | --- | --- | --- |
| `GET …` | 発表を引く | なし | 200、`PresenterPresentation` | |
| `POST …/start` | 開始する | なし | 200、`PresentationProgress` | 409 `invalid_state` |
| `POST …/end` | 終了する | なし | 200、`PresentationProgress` | 409 `invalid_state` |
| `POST …/prepare` | 準備に戻す | なし | 200、`PresentationProgress` | 409 `invalid_state` |
| `POST …/resume` | 発表に戻す | なし | 200、`PresentationProgress` | 409 `invalid_state` |
| `PUT …/current-slide` | スライドを切り替える | JSON の `{ "slideNumber": 数値 }`。1以上の整数 | 200、`{ "currentSlide": 数値 }` | 400 `invalid_input`、404 `slide_not_found`、409 `invalid_state` |
| `PUT …/scripts/:slideNumber` | スライド1枚の台本を保存する | JSON の `{ "script": 文字列 }` | 204 | 400 `invalid_input`、404 `slide_not_found`、409 `invalid_state` |
| `PUT …/names` | 発表名と発表者名を保存する | JSON の `{ "presentationName": 文字列, "presenterName": 文字列 }`。発表名は1文字以上 | 204 | 400 `invalid_input`、409 `invalid_state` |
| `PUT …/slides/:slideNumber/images` | スライド1枚の画像を保存する | `multipart/form-data` の `thumbnail`（一覧用）と `image`（表示用）。どちらも `image/webp` のファイル | 204 | 400 `invalid_input`、404 `slide_not_found`、409 `invalid_state`、413 `file_too_large`、415 `unsupported_file_type` |
| `POST …/slides/complete` | 画像がそろったことを確かめ、発表を引けるようにする。PDF を入れ直しているときは、新しいスライドに切り替える | なし | 204 | 409 `invalid_state` |
| `PUT …/pdf` | PDF を入れ直す | `POST /api/presentations` と同じ | 204 | 400 `invalid_input`、409 `invalid_state`、413 `file_too_large`、415 `unsupported_file_type` |
| `GET …/exclamations` | 「！」の一覧を返す | なし | 200、`ExclamationList` | |
| `GET …/timer` | 経過時間の状態を取る | なし | 200、`PresenterTimer` | |
| `POST …/timer/start` | 経過時間を始める | なし | 200、`PresenterTimer` | 409 `invalid_state` |
| `POST …/timer/reset` | 経過時間を止めて0:00に戻す | なし | 200、`PresenterTimer` | 409 `invalid_state` |
| `GET …/ws` | WebSocket でつなぐ | `Upgrade: websocket` のヘッダー | 101 | 426 `upgrade_required` |

- 開始を受け付けるのは、一度も開始していない準備中の発表だけである。終了、準備に戻す操作、スライドの切り替えを受け付けるのは、発表中の発表だけである。発表に戻す操作を受け付けるのは、一度開始した準備中の発表と、終了した発表だけである（[111](adr/111-add-prepare-and-resume-and-reject-operations-in-other-states-with-invalid-state.md)）
- 受け付ける状態でないときは、409と `invalid_state` を返す。もう行き先の状態になっている発表に同じ操作が届いたときも同じである。発表者用 URL を複数の画面で開いていて、同じ操作が重ねて届いたときに起きる
- 準備に戻す操作は、状態だけを変える。現在のスライド、発表者が出したスライドの範囲、経過時間、届いた「！」は残る
- 発表に戻す操作は、最後に出していたスライドから続け、経過時間を0:00に戻す。`state_changed` のあとに、`timer_changed` を発表者用 URL の接続に配る
- スライドの切り替えは、切り替える先が現在のスライドと同じでも成功し、`current_slide_changed` を配る
- 台本の保存、発表名と発表者名の保存、PDF の入れ直しを受け付けるのは、準備中の発表だけである
- 「！」が1件でも届いた発表への PDF の入れ直しには、409と `invalid_state` を返す（[114](adr/114-reject-pdf-replacement-after-exclamations-arrive-and-fit-slides-to-new-page-count.md)）
- PDF を入れ直しても、発表名は変えない。入れ直すときのクエリの `filename` は、発表名に使わない（[136](adr/136-allow-positionless-exclamations-with-paired-position-columns.md)）
- 保存した台本は WebSocket では配らない（[064](adr/064-do-not-deliver-scripts-over-websocket.md)）。発表名と発表者名も配らない（[136](adr/136-allow-positionless-exclamations-with-paired-position-columns.md)）
- 画像の保存を受け付けるのは、画像がそろう前の発表と、PDF を入れ直している発表だけである。ほかの発表には409と `invalid_state` を返す。入れ直している発表では、スライド番号を新しいページ数で確かめる
- 画像は1枚につき5MBまでで、値は `shared/limits.ts` の `SLIDE_IMAGE_MAX_BYTES` にある。本文を読む前に、`Content-Length` が2枚分の上限とフォームの区切りの分を超えていないかを確かめる。`Content-Length` がないときと0のときは、400と `invalid_input` を返す
- 画像は `File.type` が `image/webp` で、先頭の4バイトが `RIFF`、8バイト目からの4バイトが `WEBP` のものだけを受け付ける
- 完了は、R2 に全ページの一覧用と表示用の画像があるときだけ受け付ける。入れ直している発表では、新しい PDF の画像だけを数える。1枚でもないときは409と `invalid_state` を返す。すでに完了していて入れ直していない発表には、何もせずに204を返す
- 入れ直しを完了したときは、現在のスライドと発表者が出したスライドの範囲を新しいページ数に収めてから、`slides_changed` を配る
- 経過時間を始める操作と0:00に戻す操作を受け付けるのは、発表中の発表だけである
- 経過時間が動いているときの始める操作も、409と `invalid_state` を返す。止まっているときの0:00に戻す操作は成功し、`timer_changed` を配る（[066](adr/066-reject-starting-running-timer-and-deliver-timer-changed-only-to-presenter.md)）
- `GET …/timer` は発表の状態を確かめず、保存してある値を返す。終了したあとは最後に始めた時刻が返る。発表に戻すと null に戻る
- 発表者ツール画面は開いたときとつなぎ直したときに、`GET …/timer` で経過時間の状態を取る（[051](adr/051-hold-elapsed-time-as-start-time-and-serve-it-on-its-own-route.md)）
- 発表者ツール画面は WebSocket がつながってから `GET …/timer` を送る。応答を待つ間に `timer_changed` が届いたら、その応答は使わない（[080](adr/080-discard-timer-response-when-timer-changed-arrived-first.md)）

### 表示用

| メソッドとパス | すること | 入力 | 成功 | 失敗 |
| --- | --- | --- | --- | --- |
| `GET /api/screen/:joinCode` | 発表を引く | なし | 200、`ScreenPresentation` | 404 `presentation_not_found` |
| `GET /api/screen/:joinCode/ws` | WebSocket でつなぐ | `Upgrade: websocket` のヘッダー | 101 | 404 `presentation_not_found`、426 `upgrade_required` |

### 聴取者用

パスはどれも `/api/join/:joinCode` で始まる。表ではこの部分を `…` と書く。どのルートも発表が見つからないときは404と `presentation_not_found` を返す。

| メソッドとパス | すること | 入力 | 成功 | そのほかの失敗 |
| --- | --- | --- | --- | --- |
| `GET …` | 発表を引く | 本人の ID の cookie | 200、`AudiencePresentation` | |
| `GET …/exclamations` | 「！」の一覧を返す | 本人の ID の cookie | 200、`AudienceExclamationList` | |
| `POST …/exclamations` | 「！」を送る | JSON の `NewExclamation`、本人の ID の cookie | 201、`Exclamation` | 400 `invalid_input`、404 `slide_not_found`、409 `invalid_state`、429 `too_many_requests` |
| `PUT …/exclamations/:exclamationId/reactions/:kind` | コメントにリアクションを付ける | 本人の ID の cookie | 204 | 400 `invalid_input`、404 `comment_not_found`、409 `invalid_state`、429 `too_many_requests` |
| `DELETE …/exclamations/:exclamationId/reactions/:kind` | コメントからリアクションを外す | 本人の ID の cookie | 204 | 400 `invalid_input`、404 `comment_not_found`、409 `invalid_state`、429 `too_many_requests` |
| `GET …/ws` | WebSocket でつなぐ | `Upgrade: websocket` のヘッダー | 101 | 426 `upgrade_required` |

- 「！」を受け付けるのは、発表中の発表だけである
- 聴取者1人が送れる回数は、「！」とコメントへのリアクションの付け外しのそれぞれで、10秒に10回までである。超えた分は保存も配信もせず、429で断る。聴取者は cookie の ID で見分ける。数は発表の Durable Object のメモリーで数える（[148](adr/148-limit-audience-exclamations-and-reactions-per-audience-in-durable-object-memory.md)）
- 位置のある「！」のスライド番号は、発表者が出した中で最大のスライド番号（`maxShownSlide`）までを受け付ける
- 位置のない「！」のスライド番号は、サーバーが受け付けたときに発表者が出しているスライド（`currentSlide`）にする（[137](adr/137-put-current-slide-into-positionless-exclamations.md)）
- 「！」の一覧は、発表の状態によらず、発表のすべての「！」を返す。発表者用のルートの中身に、本人が付けたリアクションの種類（`myReactions`）を足したものである（[139](adr/139-return-all-exclamations-with-reaction-counts-and-my-reactions-only-to-audience.md)）
- 「！」の一覧に、件数の上限とページ分けはない（[139](adr/139-return-all-exclamations-with-reaction-counts-and-my-reactions-only-to-audience.md)）
- 文章付きの「！」を受け付けると、応答を返したあとで、発表の Durable Object が Workers AI を呼び、文章から言葉を取り出して D1 に保存する。保存したら、発表者用の接続に `exclamation_words_added` を送る。応答と `exclamation_added` は言葉を待たない。AI の呼び出しは発表ごとに1本の列にし、待つ間に届いたコメントはまとめて渡す。取り出せなかったときは、前後の空白を除いて全角英数字と半角カナの幅を揃えた文章を1つの言葉にする（「！」は「!」になる）（[093](adr/093-extract-reaction-words-with-workers-ai-when-exclamation-arrives.md)、[096](adr/096-queue-word-extraction-per-presentation-in-durable-object.md)）

#### コメントへのリアクション

リアクションの付け外しと本人の見分け方は [147](adr/147-require-audience-cookie-to-send-and-issue-it-when-getting-presentation.md) で決めている。

- 本人の ID は、サーバーが発行して cookie で持たせる。画面は ID を作らず、送る処理も書かない。同じオリジンへの `fetch` には、ブラウザーが cookie を付ける
- cookie の名前は `audience_id` で、値は22文字の base64url である。`HttpOnly`、`Secure`、`SameSite=Lax`、`Path=/api/join` を付け、期限は400日である
- 発表を引くルートと「！」の一覧のルートは、cookie がないか形が違うときに、新しい ID を発行して `Set-Cookie` で返す。発行したときの一覧の `myReactions` は空になる
- 「！」を送る、付ける、外すのルートは、cookie がないか形が違うときに、ID を発行せず400と `invalid_input` を返す。画面は、送る前に必ず発表を引く
- `:kind` は `shared/exclamation-kinds.ts` の定義にある種類の ID である。定義にないときは400と `invalid_input` を返す
- 付けられるのは、その発表の文章のある「！」だけである。ない ID、別の発表の「！」、文章のない「！」には、404と `comment_not_found` を返す
- 付け外しを受け付けるのは、発表中の発表だけである。発表中でないときは409と `invalid_state` を返す
- 付けるのも外すのも何回送っても同じ結果になる。付いている種類への `PUT` と、付いていない種類への `DELETE` も204を返す
- 行が増えたか減ったときだけ、`exclamation_reactions_changed` を発表者用 URL と参加リンクの接続に送る
- 画面の「自分が付けた種類」は、押したときに付け外しし、`PUT` と `DELETE` が204以外を返したら元に戻す。WebSocket のメッセージには入らない

### スライドの画像

| メソッドとパス | すること | 入力 | 成功 | 失敗 |
| --- | --- | --- | --- | --- |
| `GET /api/slide-images/:joinCode/:slidesVersion/:slideNumber/:file` | スライドの画像を返す | なし | 200、`Content-Type` は `image/webp`、`Cache-Control` は `private, max-age=31536000, immutable` | 404 `slide_image_not_found`、`Cache-Control` は `no-store` |

- 画面は発表を引いたときの応答に入っている URL をそのまま使う。画面で URL を組み立てない（[040](adr/040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）
- `:slidesVersion` は PDF を取り込むたびに替わるバージョンの文字列である。PDF を入れ直すと、画像の URL が替わる（[081](adr/081-put-slides-version-in-r2-keys-and-image-urls.md)）
- `:file` は `thumbnail.webp` か `image.webp` である。R2 のキーとの対応は [データの置き場所と構造](data.md) の「R2」にある
- 元の PDF を返すルートはない（[034](adr/034-deliver-slides-as-per-page-webp-images.md)）

### そのほか

| メソッドとパス | すること | 成功 |
| --- | --- | --- |
| `GET /api/health` | D1 と R2 を読めるかを確かめる | 200、`{ "d1": "ok", "r2": "ok" }` |

## 応答と入力の型

型は `shared/presentation.ts`、`shared/exclamation.ts`、`shared/timer.ts` にある。

```ts
type PresentationState = "preparing" | "presenting" | "ended";

type PresentationProgress = {
  state: PresentationState;
  currentSlide: number | null;
};

type Slide = { thumbnailUrl: string; imageUrl: string };
type PresenterSlide = Slide & { script: string };

type PresenterPresentation = PresentationProgress & {
  startedAt: number | null;
  endedAt: number | null;
  hasExclamations: boolean;
  joinCode: string;
  presentationName: string;
  presenterName: string;
  slides: PresenterSlide[];
};

type ScreenPresentation = PresentationProgress & { slides: Slide[] };

type AudiencePresentation = PresentationProgress & {
  startedAt: number | null;
  endedAt: number | null;
  presentationName: string;
  presenterName: string;
  slides: Slide[];
  maxShownSlide: number;
};

type CreatedPresentation = { presenterToken: string; joinCode: string };

type Exclamation = {
  id: string;
  slideNumber: number;
  position: { x: number; y: number } | null;
  kind: ExclamationKindId;
  text: string | null;
  username: string | null;
  sentAt: number;
};

type Word = { id: string; text: string };

type ExclamationWords = { exclamationId: string; words: Word[] };

type ReactionCounts = Partial<Record<ExclamationKindId, number>>;

type ExclamationReactions = { exclamationId: string; counts: ReactionCounts };

type MyReactions = { exclamationId: string; kinds: ExclamationKindId[] };

type ExclamationList = {
  exclamations: Exclamation[];
  exclamationWords: ExclamationWords[];
  reactions: ExclamationReactions[];
  timeOrigin: number | null;
};

type AudienceExclamationList = ExclamationList & { myReactions: MyReactions[] };

type PresenterTimer = { timerStartedAt: number | null };
```

- 一度も開始していない発表では、`currentSlide` は null である。準備に戻したあとと終了のあとは、最後に出していたスライドの番号になる
- `slides` はスライド番号の順に並ぶ。`thumbnailUrl` は一覧用の画像の URL、`imageUrl` は表示用の画像の URL である
- 台本（`script`）が入るのは、発表者用の応答だけである。発表名（`presentationName`）と発表者名（`presenterName`）は、発表者用と聴取者用の応答に入る。聴取者用の応答には、発表の状態によらず入る（[136](adr/136-allow-positionless-exclamations-with-paired-position-columns.md)）
- 表示用の応答には、台本、発表名、発表者名、参加リンクの文字列、発表者用の文字列が入らない。聴取者用の応答には、台本、参加リンクの文字列、発表者用の文字列が入らない
- 発表名の初期値は、元の PDF のファイル名から末尾の `.pdf` を外した値である。発表者名は、入力していないときは空の文字列である
- `maxShownSlide` は発表者が出した中で最大のスライド番号である。一度も開始していない発表では0である。準備に戻しても、発表に戻しても下がらない。発表者が一度でも出したスライドは、1からこの番号までである
- `hasExclamations` は、その発表に「！」が1件でも届いていれば true になる。true の発表では PDF を入れ直せない。入るのは発表者用の応答だけである（[114](adr/114-reject-pdf-replacement-after-exclamations-arrive-and-fit-slides-to-new-page-count.md)）
- `startedAt` は最後に発表中になった時刻、`endedAt` は終了した時刻で、どちらも Unix 時刻のミリ秒である。一度も開始していない発表では両方が null である。一度開始した発表では、準備中でも `startedAt` が入る。`endedAt` が入るのは終了している間だけで、発表に戻すと null に戻る。入るのは発表者用と聴取者用の応答で、表示用の応答には入らない。`startedAt` は WebSocket の `snapshot` と `state_changed` でも配る（[128](adr/128-deliver-last-presenting-time-in-snapshot-and-state-changed-and-return-it-with-end-time-in-presenter-and-audience-presentation.md)）
- `sentAt` と `timeOrigin` は Unix 時刻のミリ秒である。`timeOrigin` は「！」の時間の表示に使う起点である。経過時間を始めていれば `timerStartedAt`、始めていないときと0:00に戻したあとは最後に発表中になった時刻で、一度も開始していない発表では null になる。発表に戻すと起点が新しくなり、戻る前の「！」は起点より前になる
- `exclamations` は送信時刻の古い順に並ぶ
- 位置のない「！」は、`position` が null になる。`slideNumber` には、サーバーが受け付けたときに発表者が出していたスライドの番号が入る（[136](adr/136-allow-positionless-exclamations-with-paired-position-columns.md)、[137](adr/137-put-current-slide-into-positionless-exclamations.md)）
- `exclamationWords` には、言葉を取り出し終えた「！」だけが入る。文章のない「！」は入らない。`Word` の `id` は発表の中で同じ反応の言葉に共通で、`text` は最初に保存した表記である。1つの「！」の `words` に同じ言葉は1つだけ入る（[094](adr/094-store-words-in-d1-and-deliver-them-only-to-presenter.md)）
- `reactions` には、リアクションが1件以上付いたコメントだけが入る。`counts` は種類ごとの件数で、0件の種類はキーがない（[139](adr/139-return-all-exclamations-with-reaction-counts-and-my-reactions-only-to-audience.md)）
- `myReactions` は聴取者用の一覧にだけ入る。一覧を取った本人がリアクションを付けたコメントごとに、付けた種類を `shared/exclamation-kinds.ts` の定義の順で入れる
- `reactions` と `myReactions` の並び順は決めていない
- `timerStartedAt` は経過時間を最後に始めた時刻で、Unix 時刻のミリ秒である。経過時間が止まっているときは null である
- 画面は端末の今の時刻から `timerStartedAt` を引いて経過時間を数える。端末の時計がサーバーとずれていると、その分だけ表示がずれる

「！」を送るときの入力（`NewExclamation`）は、`shared/exclamation.ts` の `newExclamationSchema` で確かめる。

| キー | 型 | 決まり |
| --- | --- | --- |
| `slideNumber` | 数値。省ける | 1以上の整数 |
| `position` | `{ x: 数値, y: 数値 }`。省ける | どちらも0以上1以下 |
| `kind` | 文字列 | `shared/exclamation-kinds.ts` の定義にある種類の ID |
| `text` | 文字列。省ける | 100字まで。改行を含められない |
| `username` | 文字列。省ける | 20字まで |

空白だけの `text` と `username` はないものとして扱い、応答では null になる。

`slideNumber` と `position` は、両方を付けるか、両方を省く。片方だけのときは400と `invalid_input` を返す。両方を省けるのは `text` があるときだけで、`text` がないとき（空白だけのときも含む）は400と `invalid_input` を返す（[137](adr/137-put-current-slide-into-positionless-exclamations.md)）。

## WebSocket

### つなぐルート

| ルート | つなぐ画面 |
| --- | --- |
| `GET /api/presenter/:presenterToken/ws` | 発表者用 URL の画面 |
| `GET /api/screen/:joinCode/ws` | 表示用 URL の画面 |
| `GET /api/join/:joinCode/ws` | 参加リンクの画面 |

- ルートは URL の文字列で D1 から発表を引き、発表ごとの Durable Object にリクエストを渡す。Durable Object が接続を受ける
- 発表が見つからないときは、Durable Object を呼ばずに404と `presentation_not_found` を返す
- `Upgrade: websocket` のヘッダーがないときは、426と `upgrade_required` を返す
- ルートは接続の種類（`presenter`、`screen`、`join`）を `X-Connection-Kind` ヘッダーに入れて、Durable Object に渡す。画面が送った同じ名前のヘッダーは上書きする（[049](adr/049-pass-connection-kind-in-header-and-keep-it-in-websocket-tags.md)）
- 画面からサーバーへは操作のメッセージを送らない。操作は HTTP のルートで送る（[021](adr/021-send-operations-over-http-and-deliver-over-websocket.md)）
- 画面は、接続が開いている間、5秒ごとに文字列の `"ping"` を送る。Durable Object は起きずに、文字列の `"pong"` を返す。`"pong"` は JSON ではなく、`ServerMessage` に入らない。画面は、次の `"ping"` を送るときまでに何も届いていなければ、接続を閉じてつなぎ直す（[141](adr/141-send-ping-every-5-seconds-and-answer-pong-with-durable-object-auto-response.md)）

### サーバーが送るメッセージ

メッセージは JSON の文字列で、型は `shared/messages.ts` の `ServerMessage` である。`type` で種類を見分ける。

| `type` | ほかのキー | 送るとき |
| --- | --- | --- |
| `snapshot` | `state`、`currentSlide`、`startedAt` | つないだ直後。今の状態を送る |
| `state_changed` | `state`、`currentSlide`、`startedAt` | 発表の状態が変わったとき |
| `current_slide_changed` | `currentSlide` | 現在のスライドが変わったとき |
| `exclamation_added` | `exclamation`（`Exclamation`） | 「！」が送られたとき |
| `exclamation_words_added` | `exclamationId`、`words`（`Word[]`） | 文章付きの「！」から取り出した言葉を保存したとき |
| `exclamation_reactions_changed` | `exclamationId`、`counts`（`ReactionCounts`） | コメントのリアクションが増えたか減ったとき |
| `timer_changed` | `timerStartedAt` | 経過時間の状態が変わったとき |
| `slides_changed` | なし | PDF の入れ直しを完了し、スライドが替わったとき |

`snapshot` と `state_changed` の `startedAt` は、発表を引く応答と同じく最後に発表中になった時刻で、一度も開始していない発表では null である。参加リンクの画面は、一度開始した発表かどうかをこの値で見分ける（[128](adr/128-deliver-last-presenting-time-in-snapshot-and-state-changed-and-return-it-with-end-time-in-presenter-and-audience-presentation.md)）。

画面は、発表の状態と現在のスライドをこのメッセージだけで変える。値を変える操作の HTTP の応答は、成否を画面に出すことにだけ使う（[047](adr/047-update-screens-only-from-websocket-messages.md)）。

経過時間の表示は、`GET /api/presenter/:presenterToken/timer` の応答と `timer_changed` で変える。経過時間を始める操作と0:00に戻す操作の応答は、成否を画面に出すことにだけ使う（[051](adr/051-hold-elapsed-time-as-start-time-and-serve-it-on-its-own-route.md)）。

`timer_changed` は発表者用 URL の接続にだけ送る（[066](adr/066-reject-starting-running-timer-and-deliver-timer-changed-only-to-presenter.md)）。

`exclamation_added` は3種類すべての接続に送る。送った本人の画面にも、応答と同じ ID の「！」が届く。

`exclamation_words_added` は発表者用 URL の接続にだけ送る。同じ「！」の `exclamation_added` より後に届く（[094](adr/094-store-words-in-d1-and-deliver-them-only-to-presenter.md)）。

`exclamation_reactions_changed` は発表者用 URL と参加リンクの接続に送り、表示用 URL の接続には送らない。`counts` は、そのコメントの全種類の件数である。0件の種類はキーがない。本人が付けたかどうかは入らない（[147](adr/147-require-audience-cookie-to-send-and-issue-it-when-getting-presentation.md)）。

`slides_changed` は3種類すべての接続に送る（[083](adr/083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。発表を引き、WebSocket のメッセージも受けて、スライドを出す画面に発表を渡す部分は、`slides_changed` が届いたときとつなぎ直したときに、`usePresentationLookup` の `reload` で発表を引き直し、新しい画像の URL を得る。いま引き直すのは、発表画面に映る画面と参加リンクの切り替える部分である。参加リンクの切り替える部分は、最初につながったときも引き直す。発表者用 URL の切り替える部分は、引いた発表の状態か開始の時刻がメッセージで届いた値と違う間は引き直し、そろうまで画面を出さない（[129](adr/129-reload-presentation-on-slides-changed-and-reconnect-and-in-presenter-switch-on-state-or-start-time-change.md)）。

いまの Durable Object が送るのは、つないだ直後の `snapshot`、開始、終了、準備に戻す操作、発表に戻す操作のときの `state_changed`、スライドを切り替えたときの `current_slide_changed`、「！」が送られたときの `exclamation_added`、「！」の言葉を保存したときの `exclamation_words_added`、コメントのリアクションが増えたか減ったときの `exclamation_reactions_changed`、経過時間を始めたとき、0:00に戻したとき、発表に戻したときの `timer_changed`、PDF の入れ直しを完了したときの `slides_changed` である。

### 画面からつなぐ

画面は `src/features/sync/` の `usePresentationConnection` でつなぐ（[142](adr/142-connect-websocket-with-hook-and-reconnect-on-close-or-missing-ping-reply.md)）。hook は接続の状態を返す。接続が切れていることを画面に出すには、その状態を `ConnectionLostNotice` に渡す。

```tsx
const status = usePresentationConnection(
  { kind: "presenter", presenterToken },
  {
    onOpen: (isReconnect) => {},
    onMessage: (message) => {},
  },
);

return <ConnectionLostNotice status={status} />;
```

| 渡すもの | 中身 |
| --- | --- |
| 1つ目の引数 | つなぐ先。`{ kind: "presenter", presenterToken }`、`{ kind: "screen", joinCode }`、`{ kind: "join", joinCode }` のどれかで、`kind` に合うルートにつなぐ |
| 2つ目の引数の `onOpen` | つながるたびに呼ばれる。2回目以降につながったときは、引数が `true` になる |
| 2つ目の引数の `onMessage` | 届いたメッセージを `ServerMessage` のまま受け取る。hook はメッセージを種類で振り分けない |

- hook が返す状態は最初につないでいる間の `connecting`、つながっている間の `open`、つなぎ直している間の `reconnecting` の3つである
- 接続が切れたら、間隔を1秒から倍ずつ5秒まで延ばしてつなぎ直す。回数の上限はない
- hook を使う部品が外れると、接続を閉じる
- `ConnectionLostNotice` は状態が `reconnecting` の間だけ知らせを出す。知らせの出し方は [107](adr/107-show-notices-one-at-a-time-with-base-ui-toast-from-root.md) に従う
- つなぎ直したあとに「！」を取り直すかどうかは、画面ごとに決める。取り直す画面は `onOpen` の中で「！」の一覧を返すルートを呼ぶ

### 1本の接続を複数の部品で受け取る

状態で画面を切り替える部分は `useSharedPresentationConnection` でつなぐ。この hook は `usePresentationConnection` でつなぎ、接続の状態と `listen` を返す。`listen` に渡した `onOpen` と `onMessage` は、受け取り始めたあとにつながったときと届いたメッセージで呼ばれる。`listen` が返す関数を呼ぶと、受け取るのをやめる。

```tsx
const connection = useSharedPresentationConnection({ kind: "join", joinCode });

useEffect(
  () =>
    connection.listen({
      onOpen: (isReconnect) => {},
      onMessage: (message) => {},
    }),
  [connection.listen],
);
```

- あとから受け取り始めた部品には、つないだ直後の `snapshot` は届かない。状態と現在のスライドは切り替える部分が持ち、props で渡す
- 参加リンクでは、切り替える部分が開いたらすぐ、発表を引く応答を待たずにつなぎ、発表中のコメント画面にこの接続を渡す。参加リンクの画面の接続は1本だけになる。発表者用 URL では、切り替える部分が、状態か開始の時刻が変わったときに引き直した発表を、発表準備画面と発表者ツール画面に渡す（[130](adr/130-connect-join-switch-before-lookup-and-pass-presentation-reloaded-on-state-change-to-presenter-screens.md)）
