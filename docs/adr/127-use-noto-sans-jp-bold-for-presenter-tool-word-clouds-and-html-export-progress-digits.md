# 発表者ツールの経過時間と新着欄の見出し、2つの画面の「みんなの注目！」、HTML 出力ボタンの作成中の枚数の数字に Noto Sans JP Bold を使う

## 状態

置き換え済み（[133-use-noto-sans-jp-in-presenter-tool-word-clouds-html-export-and-slide-switcher.md](133-use-noto-sans-jp-in-presenter-tool-word-clouds-html-export-and-slide-switcher.md) を参照）

## 背景

振り返り画面の HTML 出力ボタンは、HTML ファイルを作っている間、「作成中 12 / 40ページ」のように、スライドの画像を入れ終えた枚数を出す。振り返り画面の[フレーム](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=717-10889)はボタンの文字に LINE Seed JP Bold を指定しているが、作っている間の表示はフレームにない。

LINE Seed JP は `font-variant-numeric: tabular-nums` を指定しても数字の幅が変わらない。太さ700、16pxで測ると、「1」は 7.46px、「0」は 11.60px で、指定のありなしで同じだった。そのため、数が進むたびに、数字のあとの文字が左右に動く。

[085](085-use-noto-sans-jp-bold-in-presenter-tool-and-word-clouds.md) は Noto Sans JP を指定する所を決めていた。その範囲が変わるので、085 を全体で置き換える。

085 を書いたときの背景は次のとおりである。

発表者ツールの[フレーム](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=526-7533)では、台本と操作ボタンには LINE Seed JP が指定され、経過時間、新着欄の見出し、「みんなの注目！」のワードクラウドには Noto Sans JP Bold が指定されている。振り返り画面の[フレーム](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=717-10889)では、「みんなの注目！」のワードクラウドにだけ Noto Sans JP Bold が指定され、ほかの文字は LINE Seed JP である。

[070](070-self-host-noto-sans-jp-bold-in-presenter-tool.md) ではこの書体を読み込む場所を発表者ツールに限っていた。振り返り画面の「みんなの注目！」には、発表者ツールと同じワードクラウドの部品（`src/features/exclamation/WordCloud.tsx`）を置く。この部品が書体を読み込むので、振り返り画面でもこの書体を読み込むことになる。

## 決めたこと

- [アプリの既定書体の配信方法](024-self-host-line-seed-jp-with-fontsource.md)に合わせ、発表者ツール、ワードクラウドの部品、振り返り画面（`src/screens/review/ReviewScreen.tsx`）で `@fontsource/noto-sans-jp/700.css` を読み込む
- Noto Sans JP を指定するのは次の所だけにする
  - 発表者ツールの経過時間、計測スタートボタン、新着欄の見出し
  - 発表者ツールと振り返り画面の「みんなの注目！」のワードクラウド
  - 振り返り画面の HTML 出力ボタンが作っている間に出す枚数の数字（「12 / 40」の部分）
- HTML 出力ボタンの「作成中」と「ページ」は、フレームのとおり LINE Seed JP のままにする

## 理由

太さ 700 のフォントファイルを Worker から配信すると、発表者の端末に書体がインストールされているかにかかわらず、フレームの書体で描画できる。

ワードクラウドは、文字の形を測って言葉を置く場所を決める。部品が書体を読み込めば、どちらの画面に置いても同じ書体で測って並べられる。

Noto Sans JP の太字は、0から9までの数字がすべて同じ幅である（16pxで11.39px）。枚数の数字をこの書体で書くと、桁が同じ間は、数が進んでも後ろの文字が動かない。振り返り画面ではワードクラウドのためにすでにこの書体を読み込んでいるので、読み込むファイルは増えない。

## 検討したほかの案

### LINE Seed JP のまま、いちばん広い数字「0」で埋めた文でボタンの幅を取っておく

ボタンの幅は変わらない。ただし、ボタンの中では、数が進むたびに数字のあとの「/ 40ページ」が最大で約4px左右に動く。

### 作っている間の文全体を Noto Sans JP にする

押すと、かなの形まで「HTML出力」と変わり、ボタンの見た目が切り替わったように見える。数字だけを替えれば、かなの形は変わらない。
