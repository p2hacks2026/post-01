# 画面の「表示する部分」は `<画面名>Screen`、「サーバーにつなぐ部分」は `<画面名>ScreenContainer` と名付ける

## 状態

有効

## 背景

画面のコンポーネントは「表示する部分」と「サーバーにつなぐ部分」に分けて書き、stories は表示する部分に書く（[005](005-review-ui-with-storybook.md)）。画面は `src/screens/` に置く（[013](013-split-frontend-into-routes-screens-features-components.md)）。この 2 つの部分のファイル名と、`src/screens/` の中の置き方を決める必要があった。

## 決めたこと

画面ごとに `src/screens/<画面名>/` を作り、次のファイルを置く。ディレクトリ名は kebab-case にする。

| ファイル | 置くもの |
| --- | --- |
| `<画面名>Screen.tsx` | 表示する部分。状態とハンドラーを props で受け取って描く |
| `<画面名>Screen.stories.tsx` | 表示する部分の stories。書く画面は [027](027-write-screen-stories-only-for-states-hard-to-reproduce.md) にしたがう |
| `<画面名>ScreenContainer.tsx` | サーバーにつなぐ部分。API を呼び、表示する部分に props を渡す |

- コンポーネントの名前はファイル名と同じにする
- `<画面名>` は Figma の画面の名前とそろえる
- `src/routes/` のファイルが import するのは、サーバーにつなぐ部分だけにする
- その画面だけで使う表示用のコンポーネントは、同じディレクトリに置く

サーバーにつなぐ部分の名前は、表示する部分の名前より長くなる。

## 理由

- デザインの確認で見るのは表示する部分である。表示する部分を `<画面名>Screen` にすると、stories の名前が Figma の画面の名前とそろう。部品の名前を Figma とそろえる決まり（[004](004-build-ui-components-on-base-ui.md)）と同じ考え方になる
- `Container` が付いている方がサーバーにつなぐ部分だと、名前から分かる
- 2 つのファイルが同じ `<画面名>Screen` で始まるので、ファイルの一覧で隣に並ぶ

Figma の画面に付いている名前は確かめていない。

## 検討したほかの案

### サーバーにつなぐ部分を `<画面名>Screen`、表示する部分を `<画面名>View` にする

stories の名前が `<画面名>View` になり、Figma の画面の名前とずれるので採用しなかった。

### サーバーにつなぐ部分を `<画面名>Page` にする

名前は短くなるが、`Page` と `Screen` のどちらがどちらの役割かが名前から分からない。`src/routes/` のファイルとも紛らわしいので採用しなかった。

### サーバーにつなぐ部分を `Connected<画面名>Screen` にする

「サーバーにつなぐ部分」という言い方と対応する名前である。`Container` と比べて、採用しなかった。
