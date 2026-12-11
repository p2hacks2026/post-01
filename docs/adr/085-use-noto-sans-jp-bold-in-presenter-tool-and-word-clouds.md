# 発表者ツールの経過時間と新着欄の見出し、2つの画面の「みんなの注目！」に Noto Sans JP Bold を使う

## 状態

置き換え済み（[117-use-noto-sans-jp-bold-for-presenter-tool-word-clouds-and-html-export-progress-digits.md](117-use-noto-sans-jp-bold-for-presenter-tool-word-clouds-and-html-export-progress-digits.md) を参照）

## 背景

発表者ツールの[フレーム](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=526-7533)では、台本と操作ボタンには LINE Seed JP が指定され、経過時間、新着欄の見出し、「みんなの注目！」のワードクラウドには Noto Sans JP Bold が指定されている。振り返り画面の[フレーム](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=717-10889)では、「みんなの注目！」のワードクラウドにだけ Noto Sans JP Bold が指定され、ほかの文字は LINE Seed JP である。

[070](070-self-host-noto-sans-jp-bold-in-presenter-tool.md) ではこの書体を読み込む場所を発表者ツールに限っていた。振り返り画面の「みんなの注目！」には、発表者ツールと同じワードクラウドの部品（`src/features/exclamation/WordCloud.tsx`）を置く。この部品が書体を読み込むので、振り返り画面でもこの書体を読み込むことになる。

## 決めたこと

[アプリの既定書体の配信方法](024-self-host-line-seed-jp-with-fontsource.md)に合わせ、発表者ツールとワードクラウドの部品で `@fontsource/noto-sans-jp/700.css` を読み込む。Noto Sans JP を指定するのは、発表者ツールの経過時間、計測スタートボタン、新着欄の見出しと、発表者ツールと振り返り画面の「みんなの注目！」のワードクラウドだけにする。

## 理由

太さ 700 のフォントファイルを Worker から配信すると、発表者の端末に書体がインストールされているかにかかわらず、フレームの書体で描画できる。

ワードクラウドは、文字の形を測って言葉を置く場所を決める。部品が書体を読み込めば、どちらの画面に置いても同じ書体で測って並べられる。
