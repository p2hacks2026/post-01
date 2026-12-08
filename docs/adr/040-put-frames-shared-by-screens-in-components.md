# 複数の画面の「表示する部分」が使う枠は `src/components/` に置く

## 状態

有効

## 背景

`src/components/` には Figma のコンポーネントと 1 対 1 の部品を置き、複数の画面に共通の枠は `src/routes/` に書くと決めていた（[013](013-split-frontend-into-routes-screens-features-components.md)）。

発表準備画面と振り返り画面は、左の列、見出しの場所、列の幅を変えるつまみ、縦にスクロールする右側という同じ枠を持つ。この枠は Figma のコンポーネントではなく、2 つの画面のフレームで同じ並びになっているだけである。枠の中には画面ごとの部品（スライドの一覧、右側の中身）を差し込む。

2 つの画面は URL が別で、画面の stories（[027](027-write-screen-stories-only-for-states-hard-to-reproduce.md)）でも枠ごと表示したい。この枠をどこに置くかを決める必要があった。

## 決めたこと

- 複数の画面の「表示する部分」が使う枠は、Figma のコンポーネントでなくても `src/components/` に置く
- 枠は中身を props（`children` など）で受け取り、サーバーにつなぐ処理と URL を知らない
- [013](013-split-frontend-into-routes-screens-features-components.md) のほかの決まり（import の向き、`src/routes/` に書くもの）は変えない

`src/components/` に、Figma のコンポーネントと対応しない部品が混ざる。

## 理由

- 枠は画面の「表示する部分」の中で描く。`src/routes/` のレイアウトにすると、表示する部分だけを描く stories に枠が出ない
- `src/screens/` の中に置くと、画面のディレクトリどうしが import し合う。`src/components/` なら import の向き（`screens` → `components`）を崩さない

## 検討したほかの案

### `src/routes/` のレイアウトのルートにする

[013](013-split-frontend-into-routes-screens-features-components.md) が書く「複数の画面に共通の枠」の置き場所である。stories に枠が出ず、左の列に画面ごとの中身を差し込むにはルートと画面の間で中身を受け渡す仕組みが要るので、採用しなかった。

### `src/screens/` に共通のディレクトリを作る

`screens` の中で画面どうしの import が生まれ、`src/screens/<画面名>/` に画面ごとのファイルを置く決まり（[014](014-name-screen-files-screen-and-screen-container.md)）からも外れるので、採用しなかった。
