# スライドの画像は1枚ずつフォームで受け取り、置くバージョンの全ページがそろってから発表に使う

## 状態

有効

## 背景

スライドの画像は、発表者のブラウザーがページごとに一覧用と表示用の2枚の WebP を作る（[034](034-deliver-slides-as-per-page-webp-images.md)、[035](035-generate-slide-images-in-presenter-browser-with-pdfjs.md)）。画像の受け取り方と、全ページがそろうまで発表を引けないようにすることは、[065](065-receive-slide-images-per-slide-and-hide-presentation-until-complete.md) で決めていた。065 は、PDF を入れ直すときの画像の置き直し方を決めていなかった。

R2 のキーと画像の URL には、PDF を取り込むたびに作るバージョンを入れることにした（[080](080-put-slides-version-in-r2-keys-and-image-urls.md)）。PDF を入れ直している間は、前のバージョンで発表を開けるままにし、新しいバージョンの画像がそろったら切り替える（[082](082-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。画像を保存するルートと完了のルートが、入れ直しているバージョンを扱えるようにする必要があった。

前提は次のとおりである。

- 参加リンクの文字列は発表を作るときに決まる。そのため、画像は発表を作ったあとでしか送れない
- 仕様書の「[発表準備画面](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=114-2)」は、取り込みに失敗したら発表を作らないとしている
- PDF と画像は別のリクエストで送る（[043](043-receive-pdf-as-request-body-and-metadata-in-query.md)）

## 決めたこと

### 送り方

- 画像は、スライド1枚につき1回のリクエストで受け取る。ルートは `PUT /api/presenter/:presenterToken/slides/:slideNumber/images` で、`multipart/form-data` の `thumbnail`（一覧用）と `image`（表示用）を受け取る
- 画像1枚の上限は5MBにする。値は `shared/limits.ts` の `SLIDE_IMAGE_MAX_BYTES` に置く
- フォームを読む前に、`Content-Length` を確かめる。2枚分の上限に64KBを足した値を超えたら、413と `file_too_large` を返す。`Content-Length` がないときと0のときは、400と `invalid_input` を返す
- WebP として受け付けるのは、`File.type` が `image/webp` で、先頭の4バイトが `RIFF`、8バイト目からの4バイトが `WEBP` の画像だけにする。それ以外の画像には、415と `unsupported_file_type` を返す
- R2 には `Content-Type` を `image/webp` にして保存する

### 置くバージョン

- 画像がそろう前の発表では、今のバージョン（`slides_version`）のキーに置く。スライド番号は `page_count` で確かめる
- PDF を入れ直している発表では、入れ直しているバージョン（`pending_slides_version`）のキーに置く。スライド番号は `pending_page_count` で確かめる
- どちらでもない発表には、409と `invalid_state` を返す

### 画像がそろったことの記録

- `presentations` に `slides_completed_at`（integer、NULL 可）を置く。発表を作るときは NULL にする
- 画面は全ページの画像を送ったあとに、`POST /api/presenter/:presenterToken/slides/complete` を送る。このルートは R2 の `slides/<参加リンクの文字列>/<置くバージョン>/` で始まるキーを `list` で読み、全ページの一覧用と表示用の画像があるかを確かめる。1枚でも欠けているときは、409と `invalid_state` を返す
- 全ページの画像があり、画像がそろう前の発表なら、`slides_completed_at` に今の時刻を書いて204を返す
- 全ページの画像があり、PDF を入れ直している発表なら、[082](082-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md) のとおりに切り替える
- 画像がそろったあとで PDF を入れ直していない発表に完了を送ったときは、何もせずに204を返す
- `slides_completed_at` が NULL の発表は、画像を保存するルートと完了のルートからだけ引ける。発表を引く関数（`worker/db/presentations.ts`）が NULL の行を返さないので、ほかのルートでは発表が見つからないものとして扱う
- 画像を保存するルートは、Durable Object を呼ばない。完了のルートは、PDF の入れ直しを切り替えたときだけ Durable Object に配信を頼む（[082](082-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）

### 途中で失敗したとき

- 2枚のどちらかの保存に失敗したときは、500と `internal_error` を返す。保存できた画像は消さない
- 同じスライドの画像をもう一度送ったときは、同じキーに上書きする
- 取り込みを途中でやめた発表の行、PDF、画像は消さない。消す仕組みは作らない

## 理由

### 画像がそろったことを列で持つ

- 画像がそろう前の発表がどのルートからも引けなければ、画像の欠けた発表は発表者用 URL で開けない
- 発表を引く関数が NULL の行を返さないので、ルートごとに列を確かめる処理を書かずに済む。開始のルートも同じ関数で発表を引くので、画像がそろう前の発表は開始できない
- 1ページ分の画像しか送っていない発表に完了を送ると、409が返り、発表を引く3つのルートは404のままだった。全ページを送ってから完了を送ると、204が返り、3つのルートが200を返した。テストで確かめた
- 手元の開発サーバーで、2ページの発表を作り、WebP の先頭のバイト列を持つファイルを curl で送った。全ページを送って完了を送ると204が返り、そのあと発表を引くと200が返った

### 置くバージョンを発表の状態で選ぶ

- バージョンごとにキーが分かれるので、入れ直しているバージョンに画像を置いても、前のバージョンの画像は変わらない（[080](080-put-slides-version-in-r2-keys-and-image-urls.md)）
- 入れ直している間に送った画像は、入れ直しているバージョンのキーに置かれた。新しいページ数を超えるスライド番号には、404が返った。テストで確かめた
- 完了のルートが確かめるキーの先頭にバージョンを入れるので、前のバージョンの画像は数えない。前のバージョンの画像が全ページそろっていても、入れ直しているバージョンの画像が足りなければ409が返り、発表を引くルートは前のスライドを返した。テストで確かめた

### R2 の `list` で数える

- Workers の無料プランでは、1回のリクエストから出せるサブリクエストは50回までで、R2 の呼び出しも数える（[Limits](https://developers.cloudflare.com/workers/platform/limits/)）。`head` で1枚ずつ確かめると、1ページにつき2回の呼び出しになる。25ページの発表では R2 だけで50回になり、D1 の読み書きを足すと上限を超える。[065](065-receive-slide-images-per-slide-and-hide-presentation-until-complete.md) の理由で、今回は確かめ直していない
- R2 の `list` は1回で最大1000件を返し、`truncated` が true のときは `cursor` を渡して続きを読む（[Workers API reference](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)）
- `list` を2回に分けて返す R2 に差し替えても、2回目に返ったキーを数えることを、テストで確かめた

### 画像がそろったあとは、入れ直しているバージョンにだけ保存を受け付ける

- 画像を返すルートは、応答の `Cache-Control` に `immutable` を付けている（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。画像がそろったあとに今のバージョンのキーに置き直すと、ブラウザーは前の画像を使い続けると判断した。試してはいない
- 画像がそろったあとで PDF を入れ直していない発表に画像を送ると、409が返り、R2 には何も保存されなかった。テストで確かめた

### 1枚ずつフォームで送る

- 入っている Hono 5.0.0 の `validator` は、フォームの本文を最後まで読んでから検証する（[043](043-receive-pdf-as-request-body-and-metadata-in-query.md)）。1回のリクエストを画像2枚にすると、本文の上限は約10MBになる。[043](043-receive-pdf-as-request-body-and-metadata-in-query.md) が避けたのは、最大で50MBの PDF の本文を、全部メモリに読み込むことだった
- 表示用の画像は、文字が中心の PDF で1ページの最大が約356KBだった（[034](034-deliver-slides-as-per-page-webp-images.md)）。写真の多いスライドでは測っていない。5MBは、測った最大の約14倍である
- `Content-Length` を上限より大きくしたリクエストに413が返ることを、テストで確かめた。上限ちょうどの画像は保存でき、1バイト超えた画像には413が返った
- 無料プランで、5MBの画像2枚のフォームを読む CPU 時間が上限に収まるかは、確かめていない

### 先頭のバイト列で WebP を確かめる

- `File.type` は送る側が名乗る値である。PNG のファイルを `image/webp` と名乗って送ると、415が返った。テストで確かめた
- WebP のファイルは12バイトのヘッダーで始まる。ヘッダーは `RIFF` の4文字、32ビットのファイルの大きさ、`WEBP` の4文字の順に並ぶ（[WebP Container Specification](https://developers.google.com/speed/webp/docs/riff_container)）

### 途中で失敗したものを消さない

- 取り込みを途中でやめた発表は、`slides_completed_at` が NULL のままなので、画面からは引けない
- 入れ直しを途中でやめた発表は、前のバージョンのまま引ける。入れ直しているバージョンの画像は、発表を引くルートが返す URL に入らない
- 発表を作るときにも、PDF を消す処理まで失敗したときは、残った PDF を消す仕組みを作っていない（[054](054-store-pdf-in-r2-before-creating-row-in-d1.md)）
- 同じスライドに2回送ると、後に送った画像が R2 に残ることを、テストで確かめた

## 検討したほかの案

### 画像がそろったあとも、今のバージョンに保存を受け付ける

PDF を入れ直すときに、バージョンを作らずに同じキーへ画像を置き直せる。ブラウザーに前の画像が残ると判断した。入れ直しを途中でやめると、前の画像と新しい画像が混ざる。採用しなかった。

### PDF を入れ直すときに `slides_completed_at` を NULL に戻す

画像を保存するルートと完了のルートを、作るときと同じ形のまま使える。入れ直している間は、発表を引くルートが404を返す。入れ直しを途中でやめると、台本と配った参加リンクを持つ発表がどのルートからも引けなくなる。採用しなかった。

### 列を足さず、画面が全部の画像を送り終えてから発表者用 URL へ移る

変更が画像を保存するルートだけで済み、ほかのルートに影響しない。サーバーは取り込みが終わったかどうかを知らず、画像の欠けた発表も、発表者用の文字列を知っていれば開ける。取り込みが終わったことをサーバーで確かめられないので、採用しなかった。[065](065-receive-slide-images-per-slide-and-hide-presentation-until-complete.md) で検討した案である。

### 開始のルートで画像の数を数える

列を足さずに済む。画像の欠けた発表が準備中のまま発表者用 URL で開けるので、採用しなかった。[065](065-receive-slide-images-per-slide-and-hide-presentation-until-complete.md) で検討した案である。

### 画像を1枚ずつ、本文そのもので受け取る

PDF と同じ受け取り方になり（[043](043-receive-pdf-as-request-body-and-metadata-in-query.md)）、本文をメモリに読み込まずに済む。リクエストの数が2倍になる。画像のリクエストの本文は上限でも約10MBなので、採用しなかった。[065](065-receive-slide-images-per-slide-and-hide-presentation-until-complete.md) で検討した案である。
