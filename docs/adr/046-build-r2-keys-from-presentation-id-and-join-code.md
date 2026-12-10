# R2 のキーは発表の ID と参加リンクの文字列から作り、画像の URL には参加リンクの文字列を入れる

## 状態

置き換え済み（[081-put-slides-version-in-r2-keys-and-image-urls.md](081-put-slides-version-in-r2-keys-and-image-urls.md) を参照）

## 背景

元の PDF とスライドの画像は R2 に保存し、画像は Worker のルートが R2 から読んで返す（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。R2 のキーの付け方は決めていなかった（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。画像を返すルートのパスも決めていなかった（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）。

前提は次のとおりである。

- 発表の ID は URL に出さない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）
- 元の PDF は画面に配信しない（[034](034-deliver-slides-as-per-page-webp-images.md)）
- 画像はスライド1枚につき一覧用と表示用の2枚である（[034](034-deliver-slides-as-per-page-webp-images.md)）
- 画像の URL は PDF を取り込むたびに変わるようにする。応答にはブラウザーに長い期間キャッシュさせる `Cache-Control` を付ける（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）
- 画像の URL は発表を引いたときの応答に入れて画面に渡す。画面は URL を組み立てない（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）
- 参加リンクの文字列は参加リンクと表示用 URL に含まれる。一度発行した文字列はほかの発表に割り当てない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）

## 決めたこと

R2 のキーと、画像の URL のパスを次のようにする。

| 置くもの | キー | URL のパス |
| --- | --- | --- |
| 元の PDF | `pdfs/<発表の ID>.pdf` | なし |
| 一覧用の画像 | `slides/<参加リンクの文字列>/<スライド番号>/thumbnail.webp` | `/api/slide-images/<参加リンクの文字列>/<スライド番号>/thumbnail.webp` |
| 表示用の画像 | `slides/<参加リンクの文字列>/<スライド番号>/image.webp` | `/api/slide-images/<参加リンクの文字列>/<スライド番号>/image.webp` |

- 参加リンクの文字列は D1 に保存している形（大文字で、ハイフンなし）で使う
- スライド番号は1から数える10進の数字で書く
- 画像を返すルートは、URL のパスから先頭の `/api/slide-images/` を除き、残りの前に `slides/` を付けたものをキーにして、R2 から読む
- キーのための列は D1 に足さない。キーは `presentations` の `id` と `join_code` から作る
- PDF を入れ直したときに画像の URL を変える方法は、この ADR では決めない

## 理由

- 参加リンクの文字列はほかの発表に割り当てない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。この文字列で始まるキーと URL は発表ごとに違うものになる
- スライドの画像は参加リンクを開いた画面と表示用 URL を開いた画面に出す。どちらの URL にも参加リンクの文字列が入っている。画像の URL に同じ文字列を入れても、画像を見られる人の範囲は変わらないと判断した
- 発表の ID は URL に出さない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。元の PDF は URL から読ませないので、キーに ID を使える
- 画像を返すルートがキーの先頭に `slides/` を付ければ、このルートからは `pdfs/` で始まるキーを読めないと判断した。画像を返すルートはまだ実装していない
- 仮のルートは `GET /api/slide-images/:key{.+}` で、`/` を含むキーを受け取る。仮の応答に入れている URL（`/api/slide-images/stub/1/thumbnail.webp`）も、同じ深さの形である
- キーを `id` と `join_code` から作れば、D1 に列を足さずに済む（[045](045-keep-scripts-as-json-column-and-exclamations-in-separate-table.md)）
- PDF を取り込む操作は、今は発表を作るときの1回だけである。PDF を入れ直すルートは、仮の応答を返すだけで、まだ実装していない。入れ直しても参加リンクの文字列は変わらないので、入れ直しを実装するときには、画像の URL を変える方法を決める必要がある

## 検討したほかの案

### PDF を取り込むたびに推測できない文字列を作り、D1 の列に持つ

キーと URL をその文字列で始めれば、入れ直すたびに URL が変わる。`presentations` に列が1つ増える。PDF を取り込む操作が発表を作るときの1回だけであるうちは、参加リンクの文字列で足りるので、採用しなかった。

### 画像のキーにも発表の ID を使う

キーの付け方が PDF と画像でそろう。画像のキーを URL にそのまま使うと、発表の ID が URL に出る。URL とキーの対応を別に持つ必要があるので、採用しなかった。
