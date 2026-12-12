# 発表者ツールの経過時間と新着欄の見出し、2つの画面の「みんなの注目！」に加え、`SlideSwitcher` のスライド番号にも Noto Sans JP を使う

## 状態

有効

## 背景

[085](085-use-noto-sans-jp-bold-in-presenter-tool-and-word-clouds.md) では、`@fontsource/noto-sans-jp/700.css` だけを読み込み、Noto Sans JP を指定する場所を発表者ツールの経過時間、計測スタートボタン、新着欄の見出しと、発表者ツール・振り返り画面の「みんなの注目！」のワードクラウドだけに限っていた。

スライドの切り替えの部品（`src/components/SlideSwitcher.tsx`）の番号は既定書体の LINE Seed JP で描画していた。Storybook（Chromium）で 16px・`tabular-nums` 指定の数字 0〜9 の幅を測ると、LINE Seed JP では `1` が 7.46px、`0` が 11.60px と数字ごとに最大 4.14px 異なり、スライドを切り替えるたびに番号の幅と前後のボタンの位置が変わった（#242）。

## 決めたこと

- [アプリの既定書体の配信方法](024-self-host-line-seed-jp-with-fontsource.md)に合わせ、発表者ツールとワードクラウドの部品では `@fontsource/noto-sans-jp/700.css` を読み込み、経過時間、計測スタートボタン、新着欄の見出し、発表者ツールと振り返り画面の「みんなの注目！」のワードクラウドに Noto Sans JP Bold を指定する
- `SlideSwitcher` では `@fontsource/noto-sans-jp/latin-400.css` を読み込み、スライド番号と `/` に Noto Sans JP Regular（太さ 400）と `tabular-nums` を指定する
- Noto Sans JP を指定するのは上記の箇所だけにする

## 理由

- Storybook（Chromium）で `@fontsource/noto-sans-jp/latin-400.css` の 16px・`tabular-nums` を測ると、数字 0〜9 はすべて 8.8828px で一致した
- `SlideSwitcher` に出る文字は数字と `/` だけであり、日本語の文字を含まない。`@fontsource/noto-sans-jp/latin-400.css` は Latin のサブセット（7 行の CSS と 13 KB の woff2）だけを読み込むので、ビルド出力や CSS の増加を抑えつつ、単体の stories を含めどの画面からでも同じ書体で描画できる
- 太さ 400 のままなので、既存のデザインの太さを変えずに等幅の数字にできる

## 検討したほかの案

### `@fontsource/noto-sans-jp/400.css` を読み込む

日本語の文字を含む 100 以上の unicode-range サブセット（CSS 約 110 KB）がビルド出力に増える。`SlideSwitcher` には数字と `/` しか出ないので採用しなかった。

### すでに読み込んでいる `@fontsource/noto-sans-jp/700.css` で太字にする

追加のフォントファイルは増えない。ただしスライド番号が太字になり元のデザインの太さと変わるため、既存の太さ 400 を保てる `latin-400.css` を選んだ。
