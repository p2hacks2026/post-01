# HTML 出力には、Fontsource の woff2 のうちファイルの文字を含むものだけを data URL で入れる

## 状態

有効

## 背景

Figma の HTML 出力の md（node 148:40）の「ファイル」は、文字をアプリと同じ書体で出し、書体もファイルの中に入れ、書体の著作権の表示と規約もファイルの中に書くと定めている。HTML 出力のファイルは、サーバーにつながなくても開くだけで見られるようにする（[076](076-build-html-export-with-react-render-to-static-markup.md)）。どの書体を、どの範囲まで、どう入れるかを決める必要があった。

前提は次のとおりである。

- アプリは LINE Seed JP を Fontsource のパッケージで取り込み、Worker から配信している（[024](024-self-host-line-seed-jp-with-fontsource.md)）。ワードクラウドには Noto Sans JP の 700 を使う
- Figma の HTML 出力のフレームは、文字に LINE Seed JP の Regular と Bold を使い、ワードクラウドの見出しと言葉だけに Noto Sans JP の Bold を使っている
- Fontsource は書体を文字の範囲ごとに約120個の woff2 に分け、`unicode-range` を付けた `@font-face` を出す
- どちらの書体も SIL Open Font License 1.1 である。書体を配るときは、各コピーに著作権の表示と規約を含める必要がある

## 決めたこと

- 入れる書体は LINE Seed JP の 400 と 700、Noto Sans JP の 700 にする
- Fontsource の CSS を `?inline` を付けて import し、`@font-face` ごとに woff2 の URL と `unicode-range` を読む
- 書体ごとに、その書体で出す文字を1つでも含む woff2 だけを選ぶ。LINE Seed JP は書体なしで一度作った HTML の文字列の文字を使う。Noto Sans JP はワードクラウドの見出しと言葉の文字を使う
- 選んだ woff2 を、作り変えずに fetch して data URL にし、`@font-face` を組み立てる。組み立てる前に、書体の名前、`unicode-range`、data URL が想定の形かを確かめる
- 組み立てた CSS は別の `<style>` の子の文字列として渡す。`dangerouslySetInnerHTML` には渡さない
- その `<style>` の先頭のコメントに、2つの書体の著作権の表示と OFL 1.1 の全文を入れる。著作権の表示は woff2 の中の表示（name テーブル）を写す
- 処理は `src/features/html-export/font-faces.ts` と `src/features/html-export/embed-fonts.ts` に置く

## 理由

### 使う文字を含む woff2 だけを入れる

- Fontsource 5.3.2 の woff2 と `unicode-range` から、入れる woff2 を数えた。文字の見本は ADR の文章から日本語の部分を抜き出したもので、「！」の文章より漢字が多い。3つの書体を base64 にした合計は、固定の文言だけで約1.12MB、6000字で約1.91MB だった
- すべての woff2 を入れると、合計は約13MB になる
- 開発サーバーで、見本のファイル（6枚、「！」53件）を作った。選ばれた woff2 は63個、書体の CSS は約1.37MB、ファイルは約1.45MB だった。書体を選んで入れる処理は約0.17秒だった
- そのファイルを開くと、3つの書体（LINE Seed JP の 400 と 700、Noto Sans JP の 700）が読み込まれた。手元の Mac にはどちらの書体も入っていない。印刷した PDF にも、2つの書体が埋め込まれた

### Fontsource の CSS を `?inline` で読む

- 依存が増えない。woff2 はアプリが配信しているものと同じファイルなので、振り返り画面で出ている文字の分はブラウザーのキャッシュにある
- Vite でビルドすると、文字列の中に woff2 の URL と `unicode-range` が残ることを確かめた。4KB 未満の woff2 は data URL になるので、その場合は fetch しない
- 書体の CSS の文字列は HTML 出力ボタンを押したときに動的 import で読み込むチャンクに入る。ビルドしたチャンクは約625KB で、そのうち約390KB が書体の CSS だった。振り返り画面を開くときの読み込みは増えない

### `<style>` の子の文字列として渡す

- 076 は `dangerouslySetInnerHTML` にはコードに書いた定数だけを渡すと決めている。書体の CSS はボタンを押したときに作る値である
- React 19 は `<style>` の子の文字列を、`</style` だけ書き換えて出す。`</style><script>` を含む文字列を渡しても、`<style>` の外に出ないことを確かめた

### 著作権の表示と規約をコメントに入れる

- woff2 の name テーブルには、著作権の表示と規約の URL は残っているが、規約の本文は空だった
- Fontsource の LINE Seed JP の `LICENSE` は著作権者を「Google Inc.」と書いている。woff2 の中の表示と配布元の `OFL.txt`（github.com/line/seed）は「© LY Corporation」である
- woff2 を作り変えないので、OFL の「作り変えたもの（Modified Version）」には当たらない。Noto Sans JP の woff2 は 'Source' を予約された名前としているが、作り変えないので関わらない

## 検討したほかの案

### 文字ちょうどに切って入れる

同じ見本で、fonttools の pyftsubset で切った大きさは、3つの書体の合計で約0.17〜0.45MB だった。ブラウザーで書体を切るライブラリー（wasm）の依存が要る。切った書体は作り変えたものに当たり、Noto Sans JP では予約された名前 'Source' の扱いも確かめる必要がある。採用しなかった。

### 書体を入れない

ファイルは大きくならない。その書体のない端末では別の書体で出て、md の「アプリと同じ書体で出す」を満たさない。ワードクラウドの言葉の位置も Noto Sans JP 700 で測った位置からずれる。採用しなかった。

### すべての woff2 を入れる

文字を選ぶ処理が要らない。合計が約13MB になり、スライドの画像（52枚で約1.7MB、[077](077-shrink-display-images-to-webp-in-browser-for-html-export.md)）より大きくなる。採用しなかった。
