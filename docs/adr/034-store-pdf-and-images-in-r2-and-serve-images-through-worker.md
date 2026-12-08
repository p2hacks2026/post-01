# PDF と画像は R2 に保存し、画像は Worker を通して返す

## 状態

有効

## 背景

スライドはページごとの WebP の画像で配信し、元の PDF も保存する（[032](032-deliver-slides-as-per-page-webp-images.md)）。画像は発表者のブラウザーが作る（[033](033-generate-slide-images-in-presenter-browser-with-pdfjs.md)）。PDF と画像をどこに保存し、画像をどの経路で画面に返すかを決める必要があった。

Worker は無料プランで動かしていて、URL は `workers.dev` のものである（[デプロイの流れ](../deployment.md)）。独自ドメインは使っていない。

見積もりには、[032](032-deliver-slides-as-per-page-webp-images.md) と同じ条件を使った。

## 決めたこと

- 元の PDF とページごとの画像は、R2 に保存する
- R2 のバケットは、本番用と Preview 用の2つにする（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）
- 画像は、Worker のルートが R2 から読んで返す。バケットは公開しない
- 画像の URL は、PDF を取り込むたびに変わるようにする。応答には、ブラウザーに長い期間キャッシュさせる `Cache-Control` を付ける
- 聴取者の画面は、現在のスライドの3枚先までの画像を先に読む
- 先読みは、発表が始まる前の待機中から始める
- 先読みを取りに行く時刻は、画面ごとにばらつかせる
- 現在のスライドの画像は、先読みの画像より先に取る
- 無料プランと `workers.dev` の URL のまま始める。1日のリクエストが無料プランの上限に近づいたら、独自ドメインか有料プランを検討する
- R2 のキーの付け方は、この ADR では決めない

## 理由

### 保存先

- PDF の保存には、Cloudflare のサービスを先に検討することにしていた（[001](001-run-on-cloudflare-workers.md)）
- R2 は、Worker からバインディングで読み書きできる（[Workers API reference](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)）
- R2 の無料枠は、保存が10GB、書き込みなどの Class A の操作が月100万回、読み出しなどの Class B の操作が月1000万回である。外への転送には料金がかからない（[Pricing](https://developers.cloudflare.com/r2/pricing/)）
- 1つの発表で保存する量を、PDF を上限の50MB、画像を100ページで約10MBとして、合計約60MBと見積もった。10GBには約170件が入る。ページ数には上限がないので、100ページは見積もりのために置いた値である
- テストで、Worker のコードから R2 に保存して読み出せることを確かめた。テストは手元の workerd で動く（[009](009-test-with-vitest.md)）

### 返す経路

- `workers.dev` の URL では、Cache API の操作は効かない（[Use the Cache API](https://developers.cloudflare.com/r2/examples/cache-api/)）
- R2 のバケットを独自ドメインで公開するには、そのドメインを同じアカウントの zone として追加する必要がある。`r2.dev` の URL での公開は開発用で、レート制限がある（[Public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)）
- Worker は、応答の `Cache-Control` でブラウザーのキャッシュを指定できる（[How the Cache works](https://developers.cloudflare.com/workers/reference/how-the-cache-works/)）。画像の URL が取り込みのたびに変われば、長い期間キャッシュさせても、PDF を入れ直したあとに古い画像が出ることはないと判断した。Worker のルートから画像を返すことと、ブラウザーが画像を取り直さなくなることは、試していない
- Workers の無料プランのリクエストは、1日10万回までである（[Limits](https://developers.cloudflare.com/workers/platform/limits/)）。`run_worker_first` に書いたパスへのリクエストは必ず Worker を起動し、上限を超えると状態コード429の応答が返る（[Billing and Limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)）
- 100ページの PDF で、200人が全ページの画像を1回ずつ取ると、リクエストは2万回で、1日の上限の2割になる。ページ数には上限がなく、500ページの PDF では10万回になって上限に届く。画像のリクエストと API のリクエストは、同じ上限に数えられる
- 有料プランは月5ドルからで、月1000万回のリクエストを含む（[Pricing](https://developers.cloudflare.com/workers/platform/pricing/)）

### 先読み

- スライドが切り替わった瞬間に画像を取りに行くと、200人の画面のリクエストが同じ時刻に集まる。表示用の画像の中央値で見積もると、約17MBの通信になる（[032](032-deliver-slides-as-per-page-webp-images.md)）
- 先に読んであれば、切り替わった瞬間には通信が要らない。3枚先まで読んでおけば、スライドが短い間隔で続けて切り替わっても、切り替えた先の画像が先に届いていると見込んだ。試してはいない
- 発表が始まるときに現在のスライドと3枚先までを一度に取ると、200人で約68MBの通信になる。待機中から読み始め、取りに行く時刻をばらつかせれば、この通信が同じ時刻に集まらないと判断した
- 1つのアクセスポイントが、200人の通信をどれだけ通せるかは確かめていない

## 検討したほかの案

### R2 の署名付き URL を使い、ブラウザーが R2 から直接読む

Worker のリクエストを使わずに済む。署名付き URL は Worker のバインディングでは作れず、R2 の API トークンと S3 のクライアントが要る。独自ドメインでは使えない（[Presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)）。100ページの PDF で見積もったリクエストは1日の上限の2割なので、採用しなかった。

### R2 のバケットを公開する

独自ドメインで公開すれば、Worker を通さずに返せる。独自ドメインを使っていないことと、`r2.dev` の URL での公開が開発用であることから、採用しなかった。

### 独自ドメインを使い、Cache API でキャッシュする

独自ドメインにデプロイした Worker では、Cache API の操作が効く（[Cache](https://developers.cloudflare.com/workers/runtime-apis/cache/)）。独自ドメインを使っていないので、採用しなかった。
