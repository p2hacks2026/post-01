# PDF はリクエストの本文そのもので受け取り、ファイル名とページ数はクエリで受け取る

## 状態

有効

## 背景

元の PDF は R2 に保存する（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。1つの PDF は最大で50MBである（[034](034-deliver-slides-as-per-page-webp-images.md)）。PDF を受け取るルートは、発表を作るルートと PDF を入れ直すルートの2つである（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）。PDF をどの形で受け取るかは決めていなかった。

Worker は無料プランで動かしている（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。Worker のメモリの上限は128MBで、リクエストごとではなく isolate ごとに数える（[Limits](https://developers.cloudflare.com/workers/platform/limits/)）。

PDF と一緒に、元のファイル名とページ数も受け取る。PDF を読むのは発表者のブラウザーで、Worker は読まない（[035](035-generate-slide-images-in-presenter-browser-with-pdfjs.md)）。Worker ではページ数がわからないので、ブラウザーから受け取る。

## 決めたこと

- PDF を受け取るルートは、リクエストの本文を PDF そのものにする。`multipart/form-data` は使わない
- Worker は本文をメモリに読み込まない。R2 に保存するときは、本文のストリームをそのまま `put` に渡す
- PDF の形式は `Content-Type` で、大きさは `Content-Length` で確かめる。どちらも本文を読む前に確かめる
- `Content-Length` がないときと0のときは、400と `invalid_input` を返す（[041](041-return-api-errors-as-status-and-error-code.md)）
- 元のファイル名とページ数は、同じリクエストのクエリの `filename` と `pageCount` で受け取る
- ヘッダーとクエリの検証は `worker/validators.ts` の `pdfUpload` に書き、2つのルートで使う（[042](042-validate-input-with-zod-in-hono-validator.md)）
- クライアントは PDF を読んでページ数を得てから、PDF を送る
- クライアントは Hono RPC の呼び出しで、`init` の `body` に `File` を渡す。`Content-Type` は指定しない
- PDF とスライドの画像は、別のリクエストで送る。画像の送り方は、この ADR では決めない
- PDF を入れ直すルートについては、PDF の受け取り方だけを決める。ほかの入力と応答の形は決めない（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）

## 理由

### 本文をメモリに読み込まない

- 入っている Hono 5.0.0 の `validator` は、フォームの本文を `arrayBuffer()` で最後まで読み、読んだものを残したまま `FormData` を作る。コードを読んで確かめた
- フォームで受け取ると、大きさの検査は本文を最後まで読んだあとになる。Cloudflare の Free プランはリクエストの本文を100MBまで通す（[Limits](https://developers.cloudflare.com/workers/platform/limits/)）ので、上限の50MBを超えた本文も検査の前に読むことになる
- Workers のドキュメントは、メモリの上限を超えないための方法として、本文の全体をメモリにためずにストリームを使うことを挙げている（[Limits](https://developers.cloudflare.com/workers/platform/limits/)）
- R2 の `put` は `ReadableStream` を受け取る。渡すストリームは長さがわかっている必要があり、`Content-Length` のあるリクエストの本文はこれに当たる（[Workers API reference](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)）
- 検証用の Worker を手元の workerd で動かし、50MBのファイルを curl で送った。workerd のプロセスのメモリ（RSS）の増加を、形ごとに2回ずつ測った。測るたびに Worker を起動し直した
- R2 に保存しない形では、本文のストリームを読み捨てると2回とも38MB、`multipart/form-data` を `validator` で受けると254MBと273MBだった
- R2 に保存する形では、本文のストリームをそのまま `put` に渡すと2回とも76MB、`multipart/form-data` を `validator` で受けて `File` を `put` に渡すと325MBと324MBだった
- 手元の workerd では、増加が128MBを超えてもリクエストは成功した。本番のメモリは測っていない
- 同じ Worker で、`Content-Length` が上限を超える51MBのファイルには413が、`Transfer-Encoding: chunked` で送ったファイルには400が返った。長さを確かめずに chunked の本文を `put` に渡すと、`put` は例外を投げた

### ファイル名とページ数をクエリで受け取る

- 入っている Hono 5.0.0 の `validator` はクエリも検証できる。クライアントでは `filename` と `pageCount` が必須の文字列の型になることを、型チェックで確かめた
- `validator` のコールバックはコンテキストを受け取るので、ヘッダーを確かめて失敗の応答を返せる。クライアントで `res.status` が400、413、415のときの本文のコードが推論されることを、型チェックで確かめた
- `hc` で作ったクライアントからクエリと `init` の `body` を一緒に渡せることを、workerd の中のテストで確かめた。日本語、空白、`&` を含むファイル名がそのまま届き、送った本文と同じバイト列が R2 に保存された
- Hono RPC の入力の型には本文が含まれない。クライアントが `init` の `body` を渡し忘れても、型エラーにならない
- ファイル名が URL に含まれる

### ブラウザーが付けるヘッダー

- Chrome 158 で `fetch` の本文に `File` を渡すと、`Content-Type` には `File` の `type` が、`Content-Length` には `File` の大きさが付いた。`type` が空の `File` では、`Content-Type` が付かなかった。手元の Worker に送って確かめた。Firefox と Safari では試していない
- クライアントが `Content-Type` を `application/pdf` と指定すると、PDF でないファイルも形式の検査を通る
- `Content-Length` はスクリプトから指定できないヘッダーである（[Forbidden request header](https://developer.mozilla.org/en-US/docs/Glossary/Forbidden_request_header)）。Chrome 158 では、別の値を指定しても `File` の大きさが付いた

## 検討したほかの案

### `multipart/form-data` で受け取り、Hono の `validator` で検証する

ファイル名が本文に入り、フォームの入力の型がクライアントで推論される。Worker は PDF の全体をメモリに持ち、大きさの検査は本文を読んだあとになる。採用しなかった。

### `multipart/form-data` のまま、`validator` を使わずに `formData()` を呼ぶ

`validator` が残す分のメモリは減ると見込んだ。`formData()` が返す `File` は PDF の全体を持つので、Worker が PDF の全体をメモリに持つことは変わらない。試してはいない。採用しなかった。

### R2 の署名付き URL を使い、ブラウザーが R2 に直接送る

PDF が Worker を通らない。署名付き URL は Worker のバインディングでは作れず、R2 の API トークンと S3 のクライアントが要る（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。採用しなかった。

### ファイル名とページ数をヘッダーで渡す

ファイル名が URL に含まれない。Chrome 158 では、日本語を含む値で `Headers` を作ると `TypeError` になった。日本語のファイル名を渡すには、符号化と復号をクライアントと Worker の両方に書くことになる。採用しなかった。

### 先に JSON で発表を作り、あとで PDF を送る

ファイル名とページ数を JSON の本文で渡せるので、入力の型がクライアントで推論される。リクエストが2回になり、PDF がまだ届いていない発表が D1 に残る。採用しなかった。
