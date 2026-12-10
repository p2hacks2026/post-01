# 発表者ツールの経過時間、新着欄の見出し、「みんなの注目！」に Noto Sans JP Bold を使う

## 状態

置き換え済み（[081-use-noto-sans-jp-bold-in-presenter-tool-and-word-clouds.md](081-use-noto-sans-jp-bold-in-presenter-tool-and-word-clouds.md) を参照）

## 背景

発表者ツールの[フレーム](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=526-7533)では、台本と操作ボタンには LINE Seed JP が指定され、経過時間、新着欄の見出し、「みんなの注目！」のワードクラウドには Noto Sans JP Bold が指定されている。

## 決めたこと

[アプリの既定書体の配信方法](024-self-host-line-seed-jp-with-fontsource.md)に合わせ、発表者ツールで `@fontsource/noto-sans-jp/700.css` を読み込む。経過時間、計測スタートボタン、新着欄の見出し、「みんなの注目！」のワードクラウドにだけ Noto Sans JP を指定する。

## 理由

太さ 700 のフォントファイルを Worker から配信すると、発表者の端末に書体がインストールされているかにかかわらず、フレームの書体で描画できる。
