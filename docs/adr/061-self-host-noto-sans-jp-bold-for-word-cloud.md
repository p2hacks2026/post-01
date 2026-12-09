# ワードクラウドの Noto Sans JP Bold は Fontsource から配信する

## 状態

有効

## 背景

アプリの既定書体は [LINE Seed JP](024-self-host-line-seed-jp-with-fontsource.md) である。発表者ツール画面の[ワードクラウド](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=526-7607)は、見出しとコメントに Noto Sans JP Bold を使っている。

## 決めたこと

`WordCloud` で `@fontsource/noto-sans-jp/700.css` を読み込み、カード内にだけ Noto Sans JP を指定する。

## 理由

既定書体と同じ仕組みで、閲覧端末にインストールされたフォントに依存せずに指定書体を表示できる。フォントの配信ファイルは増えるが、読み込むウェイトはカードが使う 700 だけである。
