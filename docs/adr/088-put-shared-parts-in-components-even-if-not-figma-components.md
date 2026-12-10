# 画面や機能をまたいで使う共通の部品は、Figma のコンポーネントでなくても `src/components/` に置く

## 状態

有効

## 背景

`src/components/` には Figma のコンポーネントと 1 対 1 の部品を置くと決めている（[013](013-split-frontend-into-routes-screens-features-components.md)）。そのあと、複数の画面で使う画面の枠も、Figma のコンポーネントでなくても `src/components/` に置くと決めた（[075](075-put-layout-shared-by-screens-in-components.md)）。

発表者ツール画面の見た目をデザインに合わせるときに、次の 2 つの部品を作ることになった。どちらも Figma ではコンポーネントではなく、フレームとして描かれている。画面の枠でもないので、013 と 075 のどちらにも当たらない。

- 知らせ（`Notice`）。画面の上の中央に出す、通信が切れたことや操作が失敗したことの知らせ。Figma のフレーム「知らせ」に当たる。通信が切れたことの知らせを出す `src/features/sync/` と、発表者ツール画面、発表準備画面から使う
- 確認の共通モーダル（`ConfirmDialogPopup`）。発表の終了のような、取り消せない操作の前に出す確認。Figma のフレーム「共通モーダル」に当たる。Figma では発表準備画面の開始の確認も同じ見た目で、いまは発表者ツール画面だけが使う

`src/features/` の中のディレクトリどうしは import しないと決めている（[013](013-split-frontend-into-routes-screens-features-components.md)）。`Notice` は `src/features/sync/` から使うので、`src/features/` の中に置くと、ほかの機能や画面から使えるのは置いたディレクトリだけになる。

## 決めたこと

- 複数の画面や機能で使う共通の部品は、Figma のコンポーネントでなくても `src/components/` に置く。075 の画面の枠も、これに含める
- Figma で画面をまたぐ共通の見た目として 1 つだけ描かれたフレーム（「知らせ」「共通モーダル」）の部品も、いま使う画面が 1 つでも `src/components/` に置く
- ここに置く部品は、画面のデータも URL も知らない。中身は使う側から props で渡す
- Figma のコンポーネントでも、1 つの画面だけで使う部品は `src/screens/<画面名>/` に置く。013 の「Figma にコンポーネントとしてあるものは `components` に置く」と、[014](014-name-screen-files-screen-and-screen-container.md) の「その画面だけで使う表示用のコンポーネントは、同じディレクトリに置く」が重なるときは、014 にしたがう

`src/components/` の中に、Figma で名前を探してもコンポーネントとしては見つからない部品が混ざる。

## 理由

- `src/features/` のディレクトリどうしは import しないので、複数の機能から使う部品は、import の向き（`routes` → `screens` → `features` → `components`）で `features` より下の `src/components/` にしか置けない
- 共通の部品はどの機能にも属さないので、`src/features/` に置くと、どの機能のディレクトリに置くかの決め手がない
- Figma で共通の見た目として描かれた部品を、使う画面が増えるたびに `src/screens/` から `src/components/` へ移すと、移すたびに import が変わる

## 検討したほかの案

### 075 のまま、共通の部品ごとに ADR を足す

部品の種類が増えるたびに同じ理由の ADR が増えるので、採用しなかった。

### `src/components/` と別に `src/shared/` のような新しいディレクトリを作る

Figma のコンポーネントの部品と、それ以外の共通の部品で、置く場所を分ける案である。どちらも画面のデータを知らない表示用の部品で、import の向きで同じ位置に入るので、層を 1 つ足すほどの違いがない。採用しなかった。
