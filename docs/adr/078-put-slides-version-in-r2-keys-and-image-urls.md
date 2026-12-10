# R2 のキーと画像の URL に、PDF を取り込むたびに作るバージョンの文字列を入れる

## 状態

有効

## 背景

元の PDF とスライドの画像は R2 に保存し、画像は Worker のルートが R2 から読んで返す（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。R2 のキーと画像の URL は、発表の ID と参加リンクの文字列から作ることにしていた（[046](046-build-r2-keys-from-presentation-id-and-join-code.md)）。046 は、PDF を入れ直したときに画像の URL を変える方法を決めていなかった。

PDF を入れ直すルートを実装するので、この方法を決める必要があった。

前提は次のとおりである。

- 発表の ID は URL に出さない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）
- 元の PDF は画面に配信しない（[034](034-deliver-slides-as-per-page-webp-images.md)）
- 画像はスライド1枚につき一覧用と表示用の2枚である（[034](034-deliver-slides-as-per-page-webp-images.md)）
- 画像の URL は PDF を取り込むたびに変わるようにする。応答にはブラウザーに長い期間キャッシュさせる `Cache-Control` を付ける（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）
- 画像の URL は発表を引いたときの応答に入れて画面に渡す。画面は URL を組み立てない（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）
- 参加リンクの文字列は参加リンクと表示用 URL に含まれる。一度発行した文字列はほかの発表に割り当てない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）
- PDF を入れ直している間は、前のスライドで発表を開けるままにする（[080](080-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。前の画像と新しい画像が同時に R2 にある

## 決めたこと

R2 のキーと、画像の URL のパスを次のようにする。

| 置くもの | キー | URL のパス |
| --- | --- | --- |
| 元の PDF | `pdfs/<発表の ID>/<バージョン>.pdf` | なし |
| 一覧用の画像 | `slides/<参加リンクの文字列>/<バージョン>/<スライド番号>/thumbnail.webp` | `/api/slide-images/<参加リンクの文字列>/<バージョン>/<スライド番号>/thumbnail.webp` |
| 表示用の画像 | `slides/<参加リンクの文字列>/<バージョン>/<スライド番号>/image.webp` | `/api/slide-images/<参加リンクの文字列>/<バージョン>/<スライド番号>/image.webp` |

- バージョンは、発表を作るときと PDF を入れ直すときに、そのつど新しく作る。16バイトの乱数を base64url で書いた22文字にする
- 今のバージョンは `presentations` の `slides_version`（text、NOT NULL）に持つ。発表を引くルートは、このバージョンで画像の URL を作る
- 参加リンクの文字列は D1 に保存している形（大文字で、ハイフンなし）で使う
- スライド番号は1から数える10進の数字で書く
- 画像を返すルートは、URL のパスから先頭の `/api/slide-images/` を除き、残りの前に `slides/` を付けたものをキーにして、R2 から読む。D1 は読まない
- 画像を返すルートが受け付けるバージョンは、英数字、`_`、`-` だけでできた文字列にする
- `slides_version` を足すマイグレーションでは、すでにある行に `lower(hex(randomblob(16)))` の値を入れる。すでにある画像を、バージョンの入ったキーに移す処理は作らない

## 理由

### バージョンを入れる

- PDF を入れ直すたびにバージョンが変われば、画像の URL も変わる。長い期間キャッシュさせても、入れ直したあとに前の画像が出ることはないと判断した（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）
- 入れ直して完了すると、発表を引く3つのルートが、前と違うバージョンの URL を返した。その URL の画像は、`Cache-Control: private, max-age=31536000, immutable` で返った。テストと、手元の開発サーバーで確かめた
- 入れ直している間は、前の画像を残しておく必要がある（[080](080-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。バージョンごとにキーが分かれるので、新しい画像を置いても前の画像を上書きしない
- 画像がそろったかは、キーが R2 にあるかで確かめる（[079](079-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)）。バージョンごとにキーが分かれるので、前のバージョンの画像を数えずに済む。前のバージョンの画像が全ページそろっていても、新しいバージョンの画像が足りなければ、完了が409を返した。テストで確かめた
- PDF のキーにも同じバージョンを入れると、D1 の行が指すバージョンの PDF が R2 に残る。入れ直しを途中でやめても、今のバージョンの PDF は上書きされない

### バージョンを乱数にする

- 入れ直しを途中でやめると、そのバージョンの画像が R2 に残る。次の入れ直しでは別のバージョンを作るので、残った画像を完了のときに数えない
- 画像を全ページ送った入れ直しをやめて、もう一度入れ直し、画像を送らずに完了を送ると、409が返った。テストで確かめた
- 画像を置くバージョンは、画像を送るたびに D1 から読む。2つの画面で同時に入れ直すと、乱数でも、先の画面が送った画像が後のバージョンのキーに入る。まれな場面なので備えない
- 乱数を作る関数は、発表の ID を作るのと同じものを使える

### 参加リンクの文字列と発表の ID

- 参加リンクの文字列はほかの発表に割り当てない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。この文字列で始まるキーと URL は発表ごとに違うものになる
- スライドの画像は参加リンクを開いた画面と表示用 URL を開いた画面に出す。どちらの URL にも参加リンクの文字列が入っている。画像の URL に同じ文字列を入れても、画像を見られる人の範囲は変わらないと判断した。[046](046-build-r2-keys-from-presentation-id-and-join-code.md) の理由で、今回は確かめ直していない
- 発表の ID は URL に出さない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。元の PDF は URL から読ませないので、キーに ID を使える
- 画像を返すルートはキーの先頭に `slides/` を付けるので、このルートからは `pdfs/` で始まるキーを読めない。`pdfs/` の下に画像の URL と同じ形のキーを置いても、そのパスには404が返った。テストで確かめた

### マイグレーション

- SQLite は、既定値のない NOT NULL の列を、行がある表に `ADD` できない。sqlite3 3.54.0 で、`Cannot add a NOT NULL column with default value NULL` で失敗した。drizzle-kit 1.0.0-rc.6 が作った SQL は、この `ADD` だった
- そのため、表を作り直して行を移す SQL に書き換えた。行を2つ入れた表に適用すると、行は残り、それぞれに違う32文字のバージョンが入った。テストで確かめた。書き換えたあとに `drizzle-kit generate` を実行すると、差分は出なかった
- 本番では、マイグレーションを適用してから新しい Worker が動くまでの間、前の Worker は `slides_version` を入れずに行を作ろうとする。この間は、発表を作るルートが失敗すると判断した。試してはいない
- Preview 用のデータベースは共有していて、マイグレーションは `main` に push されたときに適用する（[015](015-share-preview-resources-and-migrate-d1-on-main.md)）。適用したあと、この変更を取り込んでいない PR の Preview では、発表を作るルートが失敗すると判断した。反対に、適用する前は、この変更を入れた PR の Preview で発表を作るルートが失敗すると判断した。どちらも試してはいない
- すでにある行の画像は、バージョンのないキーにある。移す処理を作らないので、その画像は返せなくなる。公開する前のデータなので、移さないことにした

## 検討したほかの案

### キーを変えず、URL に `?v=<値>` を付ける

D1 の列は1つで済み、キーの形も変わらない。新しい画像は前の画像と同じキーに上書きされるので、入れ直しを途中でやめると、前の画像と新しい画像が混ざる。画像がそろったかを確かめるときも、前の画像を数えてしまう。採用しなかった。

### バージョンを連番にする

URL が短くなり、読みやすい。今の番号に1を足して作ると、途中でやめた入れ直しと次の入れ直しが同じ番号になり、残った画像を完了のときに数えてしまう。採用しなかった。

### `slides_completed_at` の値をバージョンに使う

列を足さずに済む。この値は全ページの画像がそろったときに決まるので、画像を送る時点ではバージョンが決まらない。採用しなかった。

### 画像のキーにも発表の ID を使う

キーの付け方が PDF と画像でそろう。画像のキーを URL にそのまま使うと、発表の ID が URL に出る。URL とキーの対応を別に持つ必要があるので、採用しなかった。[046](046-build-r2-keys-from-presentation-id-and-join-code.md) で検討した案である。
