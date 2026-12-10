# 複数の画面で使う画面の枠は、Figma のコンポーネントでなくても `src/components/` に置く

## 状態

置き換え済み（[090-put-shared-parts-in-components-even-if-not-figma-components.md](090-put-shared-parts-in-components-even-if-not-figma-components.md) を参照）

## 背景

`src/components/` には Figma のコンポーネントと 1 対 1 の部品を置くと決めている（[013](013-split-frontend-into-routes-screens-features-components.md)）。

発表準備画面と振り返り画面は、左の列の作りが同じである。左の列は、上の見出しの場所、縦にスクロールするスライドの一覧、列の幅を変えるつまみでできている。2 つの画面から使える部品に切り出すことになったが、Figma ではこの左の列はコンポーネントではなく、画面ごとのフレーム「左UI」である。013 の層のどれにも当たらないので、置き場所を決める必要があった。

## 決めたこと

- 複数の画面で使う画面の枠は、Figma のコンポーネントでなくても `src/components/` に置く
- 最初に置くのは、左の列と右側のスクロールする場所を持つ `SidebarLayout` である。画面ごとの色の違いは `tone`（`light` と `dark`）のバリアントで切り替える
- 画面の中身（スライドの一覧、右側の中身）は、画面から props で渡す。枠は画面のデータを知らない

`src/components/` の中に、Figma で名前を探しても見つからない部品が混ざる。

## 理由

- 枠は画面のデータも URL も知らない表示用の部品で、import の向き（`routes` → `screens` → `features` → `components`）の一番下に置ける
- `src/features/` は機能ごとのディレクトリで（[013](013-split-frontend-into-routes-screens-features-components.md)）、枠はどの機能にも属さない
- `src/screens/<画面名>/` には、その画面だけで使うものを置くと決めている（[014](014-name-screen-files-screen-and-screen-container.md)）

## 検討したほかの案

### 画面ごとに左の列を書く

部品を切り出さず、それぞれの画面で同じ枠を書く案である。列の幅を変える動きが 2 か所に重なり、片方だけ直す食い違いが起きやすいので採用しなかった。

### `src/layouts/` のように新しいディレクトリを作る

置くものが今は 1 つだけで、層を 1 つ足すほどの量がないので採用しなかった。
