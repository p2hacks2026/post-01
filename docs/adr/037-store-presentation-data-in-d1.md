# 発表のデータは D1 に保存し、Durable Object は配信だけに使う

## 状態

置き換え済み（[044-store-values-that-change-during-presentation-in-durable-object.md](044-store-values-that-change-during-presentation-in-durable-object.md) を参照）

## 背景

実行基盤は Cloudflare Workers で、データの保存に Cloudflare のどのサービスを使うかは、別の ADR で決めることにしていた（[001](001-run-on-cloudflare-workers.md)）。同期には発表ごとの Durable Object を使うが、データをどこに保存するかは決めていなかった（[020](020-sync-with-one-durable-object-per-presentation.md)）。

保存するデータには、次の条件がある。

- 発表は複数の種類の URL から引く。URL に入れる文字列は、ほかの発表と重ならないようにする
- 発表の途中で変わる値（状態、現在のスライドなど）は、同じ発表につないだ複数の画面から同時に変えられることがある。同時に届いた操作のどれが後かを、サーバーの1か所で決める必要がある
- Preview では、D1 のデータベースをすべての PR で共有する。Durable Objects は PR ごとに分かれ、Preview が消されるとデータも消える（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）

## 決めたこと

- 発表、台本、「！」は D1 に保存する
- 発表の途中で変わる値も D1 に保存する
- 同時に届いた操作の順は、D1 への書き込みで決める
- Durable Object は WebSocket の接続と配信だけに使い、データを保存しない
- D1 のデータベースは、本番用の `prex` と Preview 用の `prex-preview` の2つにする。バインディングの名前はどちらも `DB` にする
- 配信したメッセージの順を画面がどう見分けるかは、この ADR では決めない
- PDF の保存先は、この ADR では決めない

## 理由

- Cloudflare のドキュメントは、D1 を使う場面として、データ全体に SQL でその都度問い合わせる場面を挙げている。Durable Objects を使う場面としては、ユーザーやリソースごとにデータベースを持つ場面を挙げている（[Storage options](https://developers.cloudflare.com/workers/platform/storage-options/)）。URL の文字列から発表を引く問い合わせと、文字列がほかの発表と重ならないことの確認は、発表をまたぐ。D1 の場面に当たると判断した
- 1つの D1 のデータベースは、クエリを1つずつ処理する。同時に届いたリクエストは待ち行列に入る（[Limits](https://developers.cloudflare.com/d1/platform/limits/)）。ドキュメントは、条件のある状態の変更を `UPDATE ... WHERE ... RETURNING` の1文で書くように勧めている（[SQL statements](https://developers.cloudflare.com/d1/sql-api/sql-statements/)）。値を変える操作を1文の `UPDATE` で書けば、同時に届いた操作にも順がつくと判断した。試してはいない
- Durable Object の役割を配信だけにしたかった。値を D1 に置けば、Durable Object は値を持たずに済む
- Durable Object は、ストレージ以外の I/O を待つ間に、ほかのリクエストを割り込ませる（[Storage options](https://developers.cloudflare.com/workers/platform/storage-options/)）。D1 の呼び出しがこの I/O に当たるかどうかは、読んだページに書かれていなかった。当たるなら、Durable Object の中で操作を順に処理して D1 に書くには、待ち行列を書く必要があると判断した
- Durable Object にデータを置くと、Preview では、共有の D1 にある発表に対応するデータが、ほかの PR の Preview にないことになる。D1 だけに置けば、どの PR の Preview も同じデータを読むと判断した。試してはいない
- D1 だけに置けば、スキーマのマイグレーションは D1 の流れ（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）だけで済む。Durable Object の SQLite にも表を置くと、Durable Object の中でマイグレーションを適用する仕組みが別に要る（[Drizzle <> Cloudflare Durable Objects](https://orm.drizzle.team/docs/connect-cloudflare-do)）
- D1 の無料プランの上限は、1つのデータベースが500MB、1行が2MB、書き込みが1日10万行、Worker の1回の呼び出しでのクエリが50回である（[Limits](https://developers.cloudflare.com/d1/platform/limits/)、[Pricing](https://developers.cloudflare.com/d1/platform/pricing/)）。台本と「！」は文章なので、この上限に収まると見込んだ。量の見積もりはしていない
- D1 のデータベースを作り、テストで、Worker のコードから保存して読み出せることを確かめた。手元の開発サーバーでは、Worker から表を読めることと、Wrangler のコマンドで保存した行を読み出せることを確かめた

## 検討したほかの案

### D1 には URL から発表を引く表だけを置き、中身は Durable Object の SQLite に置く

Durable Object の SQLite への書き込みは同期的に終わる（[SQLite-backed Durable Object Storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)）ので、「！」を D1 を待たずに保存できる。Preview で D1 と Durable Object のデータが食い違うことと、マイグレーションの仕組みが2つになることから、採用しなかった。

### 発表の途中で変わる値の順を Durable Object で決める

操作を Durable Object のメソッドで受け、1件ずつ D1 に書いてから配信する案である。保存の順と配信の順がそろう。Durable Object を配信だけに使う形にしたかったので、採用しなかった。

値を Durable Object のストレージに置く案も考えた。データが D1 と Durable Object の2か所に分かれるので、採用しなかった。
