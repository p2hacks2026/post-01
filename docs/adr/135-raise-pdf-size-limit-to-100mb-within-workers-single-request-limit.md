# PDF の上限を受信リクエスト本文の上限に合わせて 100MB に引き上げ、既存のストリーム保存方式を維持する

## 状態

有効

## 背景

これまで PDF の大きさの上限は `shared/limits.ts` の `PDF_MAX_BYTES` で 50MB（`50 * 1024 * 1024` バイト）としていた。画像や写真を多く含む発表資料では 50MB を超える PDF もあり、仕様として上限を 100MB に引き上げる必要があった。

PDF は [036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md) のとおり R2 に保存し、[043](043-receive-pdf-as-request-body-and-metadata-in-query.md) のとおり Worker がリクエストの本文そのものを受け取り、メモリに読み込まず `c.req.raw.body` をそのまま R2 の `put` に渡して保存している。

Worker への受信リクエスト本文の上限はドメインの Cloudflare プランで決まり、Workers のプランでは変わらない（Free と Pro は 100MB、Business は 200MB。超過したリクエストは Worker に届く前にエッジが 413 を返す。[Limits](https://developers.cloudflare.com/workers/platform/limits/)）。このアカウントは Workers Paid にしているが、本文の上限は変わらない。また、ドキュメントには `workers.dev` での上限が明記されていないが、本番も Preview も `workers.dev` で動かしている（[デプロイの流れ](../deployment.md)）。Worker のメモリ上限は isolate ごとに 128MB である。100MB への引き上げにあたって、既存の単一リクエスト・ストリーム方式を維持するか、R2 のマルチパートアップロードや署名付き URL へ切り替えるかと、上限の厳密なバイト数（100 MiB = `100 * 1024 * 1024` か、10 進の 100 MB = `100 * 1000 * 1000` か）を決める必要があった。

## 決めたこと

- `shared/limits.ts` の `PDF_MAX_BYTES` を `100 * 1024 * 1024`（100 MiB = 104,857,600 バイト）に引き上げる
- PDF の受け取りと保存は [043](043-receive-pdf-as-request-body-and-metadata-in-query.md) のまま、リクエスト本文をストリームで `BUCKET.put` に直接渡す単一リクエスト方式を維持する
- スライド画像（WebP）1枚あたりの上限（`SLIDE_IMAGE_MAX_BYTES` = 5 MiB）は変えない（[082](082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)）
- 既存の ADR（[034](034-deliver-slides-as-per-page-webp-images.md)、[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)、[043](043-receive-pdf-as-request-body-and-metadata-in-query.md)、[054](054-store-pdf-in-r2-before-creating-row-in-d1.md)、[082](082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)）の決定事項（WebP 配信、R2 保存、ストリーム受信、保存順、画像1枚ごとのフォーム受信）は変えないため、置き換えは行わない

## 理由

- 現行実装は `POST /api/presentations` と `PUT /api/presenter/:presenterToken/pdf` のどちらも、`pdfUpload` で `Content-Length` を確かめたうえで `c.req.raw.body` をそのまま `c.env.BUCKET.put` に渡している。Worker のメモリに PDF 全体を展開しないため、100MB に引き上げても 128MB のメモリ上限と衝突しない構成になっている
- R2 の単一 `put` の上限は 5 GiB（実効 4.995 GiB）であり、100MB の保存に十分余裕がある（[Limits](https://developers.cloudflare.com/r2/platform/limits/)）
- リクエスト本文は `multipart/form-data` ではなく PDF そのものであるため、フォーム境界のオーバーヘッドがなく、100 MiB ちょうどの PDF でもリクエスト本文は 104,857,600 バイトに収まる
- 既存の定数（`50 * 1024 * 1024`、`5 * 1024 * 1024`）および画面表示の計算（`PDF_MAX_BYTES / 1024 / 1024`）はすべて 2 進単位（MiB）で揃えている
- R2 の無料枠（保存 10GB）に対する見積もりは、[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md) と同じ前提（画像 100 ページで約 10MB）で 1 発表あたり上限約 110MB となり、約 90 件（50MB 上限時の約 170 件から約半数）が入る。PDF 入れ直し時に旧バージョンを消さない方針（[083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）のため、上限の引き上げにより容量消費のペースは増えるが、当面の運用では無料枠内に収まると判断した
- ローカルのテスト（`worker/routes/presentations.test.ts`）では、`FixedLengthStream` で 100 MiB ちょうどの本文をストリーム送信して 201 が返ること、上限を 1 バイト超える `Content-Length` に 413 と `file_too_large` が返ることを確かめた
- ドキュメントには `workers.dev` での受信リクエスト本文の上限が書かれていないため、Preview 環境（`pr-334-prex.fnova.workers.dev`）に `curl` で `POST /api/presentations?filename=test.pdf&pageCount=1`（`Content-Type: application/pdf`）を送って確かめた。104,857,600 バイト（100 MiB ちょうど）の `%PDF-1.4` 始まりデータで `HTTP/2 201` が返り（所要約 9.5 秒、R2 へのストリーム保存を含めて Workers の 128MB メモリ上限・CPU 時間上限に引っかからない）、104,857,601 バイト（100 MiB + 1 バイト）で Cloudflare エッジから `HTTP/2 413` が返った。本番も Preview と同じ `workers.dev` で動かしているため（[デプロイの流れ](../deployment.md)）、この実測は本番にも当てはまると判断した。クライアント（`src/screens/presentation-setup/import-pdf.ts`）は通常送信前の `validatePdfFile` で弾くほか、万一エッジから HTML の 413 が返っても JSON を読まずにステータスコード 413 のみで `"too-large"` として扱える
- ブラウザ側（`src/features/pdf/loadPdf.ts`）は `file.arrayBuffer()` で PDF 全体をメモリに読んで PDF.js に渡すが、対象は PC のブラウザであるため 100MB でも扱えると判断した

## 検討したほかの案

### 10 進の 100MB（`100 * 1000 * 1000` バイト）にする

Cloudflare のエッジ制限の表記「100MB」に対して約 4.8MB の余裕ができ、macOS Finder の 10 進表記とも一致する。一方で、既存の `SLIDE_IMAGE_MAX_BYTES`（`5 * 1024 * 1024`）と単位が混在し、Windows が 100MB と表示するファイル（実際は 100 MiB）が弾かれる。Preview 環境の実測で 100 MiB ちょうど（104,857,600 バイト）が 201 で通り、104,857,601 バイトが 413 になることを確かめられたため、既存の 2 進単位と揃えるほうが一貫すると判断して採用しなかった。

### Worker 経由の R2 マルチパートアップロード（チャンク分割送信）に切り替える

100MB を超える PDF も送れるようになり、エッジの単一リクエスト上限を回避できる。しかし、クライアントの分割送信・失敗時の途中アップロード中断・D1 との整合処理など設計と実装が大きく複雑になる。今回は 100MB が要件であり、単一リクエスト上限の範囲で収まるため採用しなかった。

### R2 の署名付き URL を使い、ブラウザから R2 に直接送る

PDF が Worker を通らなくなり、100MB を超えるファイルも扱える。しかし [036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)・[043](043-receive-pdf-as-request-body-and-metadata-in-query.md) のとおり、Worker バインディングでは署名付き URL を作れず、R2 の API トークン管理と S3 クライアントの依存が増えるため採用しなかった。
