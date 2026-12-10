# HTML 出力に入れるスライドの画像は、表示用の画像をブラウザーで長辺1280pxの WebP に縮めて作る

## 状態

有効

## 背景

HTML 出力のファイルにはスライドの画像と「！」の種類のアイコンを data URL で入れる（[076](076-build-html-export-with-react-render-to-static-markup.md)）。Figma の HTML 出力の md（node 148:40）の「ファイル」は、スライドの画像を長辺1280pxまでに縮めて入れると定めている。保存してあるスライドの画像は、一覧用（長辺320px）と表示用（長辺1920px）の2段階の WebP である（[034](034-deliver-slides-as-per-page-webp-images.md)）。どの画像から、どの形式と品質で作るかと、アイコンをどう data URL にするかを決める必要があった。

## 決めたこと

### スライドの画像

- HTML 出力ボタンを押したときに、表示用の画像（`imageUrl`）を取り直し、発表者のブラウザーで縮める。縮めた画像は保存しない
- 縦横の比を保って、長辺を1280pxまでに縮める。長辺が1280px以下の画像は大きくしない
- `OffscreenCanvas` に描き、`convertToBlob` で WebP に書き出す。品質は0.8にする
- 書き出した結果が WebP でなかったときは、ファイルを作らずに失敗として扱う
- 画像は1枚ずつ順に処理する
- 処理は `src/features/html-export/slide-image.ts` に置く

### 種類のアイコン

- SVG を `?inline` を付けて import し、種類の ID から data URL を引く対応表 `EXCLAMATION_KIND_ICON_DATA_URLS` を作る
- 置き場所は `src/features/exclamation/kind-icon-data-urls.ts` にする。画面で `<img>` に渡す `EXCLAMATION_KIND_ICONS`（[059](059-put-exclamation-kind-icons-as-svg-in-features-and-look-up-by-kind-id.md)）は変えない

## 理由

### 表示用の画像をブラウザーで縮める

- 034 では、2段階のどちらとも違う大きさの画像が要る場面で、表示用の画像をブラウザーで縮めて使い、縮めた画像は保存しないと決めている
- 振り返り画面は同じ表示用の画像を出していて、画像はブラウザーに長い期間キャッシュさせる `Cache-Control` を付けて返している（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。取り直しはブラウザーのキャッシュから読むと見込んでいる。確かめてはいない

### WebP の品質0.8だけにする

- 品質の値と、WebP でないときに失敗にする扱いは、PDF を取り込むときと同じにした（[035](035-generate-slide-images-in-presenter-browser-with-pdfjs.md)）
- 035 では、取り込みに使うブラウザーを、WebP を書き出せるものに限ってよいと判断している。振り返り画面を開くのも発表者なので、同じ判断にした。MDN の互換性のデータでは、Safari は `toBlob` で WebP を書き出せない（035）。`toBlob` は対応していない形式を指定すると PNG で書き出す（035）。実装で使う `convertToBlob` も同じ動きをすると見込んでいる。`convertToBlob` の資料と Safari では確かめていない。書き出した Blob の形式を見て判定するので、どちらの動きでも WebP でない画像は入らない
- 034 で比べたとき、同じ画像の JPEG は WebP の約2倍の大きさだった

### 1枚ずつ処理する

- 表示用の画像を1枚展開すると、1920×1080なら約8MB（1920 × 1080 × 4バイト）になる。50枚を同時に展開すると約400MBになると見積もった。測ってはいない

### 測った大きさと時間

- 文字の多い講義のスライドの PDF（52ページ、4:3）を `pdftoppm` で長辺1920pxにし、`cwebp` の品質80で表示用の画像にした。これを手元の開発サーバーに保存し、「！」を200件送った発表を作った。画像はアプリの取り込み（PDF.js）では作っていない
- agent-browser で動かした Chrome で HTML 出力ボタンを押した。ファイルは2,547,792バイトだった。押してからダウンロードが始まるまでは、1回目が約2.7秒、2回目が約2.5秒だった。手元の Mac 1台で、開発サーバーで測った値である
- ファイルの中のスライドの画像はどれも1280×960の WebP だった。1枚の中央値は約33KB、最大は約73KB、52枚の合計は約1.7MBだった
- ネットワークを切ったブラウザーでファイルを開くと、52枚の画像がすべて表示された

### アイコンを `?inline` で import する

- Vite 8.4.2 は4KB未満の SVG の import に、開発サーバーでもビルドでも data URL を返す（`build.assetsInlineLimit`）。いまの6個の SVG は2.6KB以下なので、`EXCLAMATION_KIND_ICONS` の値もすでに data URL である。ただ、SVG が4KB以上になると URL を返すようになり、ファイルの外を指すことになる
- `?inline` を付けた import は大きさによらず data URL を返す。Vite 8.4.2 のコードで確かめた
- ビルドすると、6個の data URL は HTML 出力を作る処理のチャンクに入った。そのチャンクはボタンを押したときに動的 import で読み込む（076）ので、振り返り画面を開くときの読み込みは増えない

## 検討したほかの案

### WebP を書き出せないときは JPEG で書き直す

Safari でもファイルを作れる。書き出しの分岐が1つ増える。取り込みと同じく WebP を書き出せるブラウザーに限ることにしたので、採用しなかった。

### JPEG だけで書き出す

どのブラウザーでも同じ形式で書き出せる。034 の比較では、大きさが WebP の約2倍になる。採用しなかった。

### アイコンをボタンを押したときに fetch して data URL にする

`EXCLAMATION_KIND_ICONS` の URL をそのまま使える。取得に失敗したときの扱いが要り、値も同期で決まらない。import で決まる値で足りるので、採用しなかった。

### `EXCLAMATION_KIND_ICONS` の import に `?inline` を付ける

対応表が1つで済む。059 の「値は Vite が SVG の import に返す URL」を変えることになり、059 を置き換える必要がある。画面で `<img>` に渡す値を変える理由がないので、採用しなかった。
