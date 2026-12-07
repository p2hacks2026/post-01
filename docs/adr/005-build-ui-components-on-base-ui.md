# UI の部品は Base UI の上に自作し、Figma のコンポーネントと 1 対 1 で作る

## 状態

有効

## 背景

ダイアログ、メニュー、ツールチップのような部品を、どのライブラリで作るかを決める必要があった。実装は Figma のデザインに忠実にしたいので、Figma の構造と実装の構造が対応することを重視する。

## 決めたこと

- UI の部品は、Base UI（`@base-ui/react`）の上に自分たちで作る。見た目が付いた部品集は使わない
- Base UI を使うのは、開閉、フォーカスの管理、キーボード操作が要る部品だけにする。見た目だけの部品は、HTML の要素に Tailwind CSS で書く
- 部品は Figma のコンポーネントと 1 対 1 で作り、名前とプロパティを Figma とそろえる

## 理由

- Base UI は見た目を持たない（[Quick start](https://base-ui.com/react/overview/quick-start)）。見た目が付いた部品を Figma に合わせて書き直す手間がない
- 部品が Trigger、Backdrop、Popup のように細かく分かれていて、描画する要素を `render` で差し替えられる（[Composition](https://base-ui.com/react/handbook/composition)）。Figma のレイヤーと対応させやすいとみている。1 つの部品が 1 つの DOM 要素になることは、ドキュメントでは確かめていない
- 開閉の動きは CSS の transition で書け、Motion と組み合わせる方法もドキュメントにある（[Animation](https://base-ui.com/react/handbook/animation)）

## 検討したほかの案

### shadcn/ui

見た目が付いた部品をコピーして使うライブラリなので、Figma のデザインに合わせるには見た目を書き直すことになる。見た目を持たない部品から作る方が手間が少ないと判断して採用しなかった。

### React Aria Components

専用の `Button` で入力の違いをそろえる仕組みや、日付の入力、色の選択の部品がある（[Button](https://react-aria.adobe.com/Button)）一方で、それらのコンポーネントを使う予定が今のところないこと、また React コンポーネントと Figma 上のコンポーネントとの対応を 1:1 で取りづらいことから採用しなかった。ダイアログを開くボタンのように押す操作をする部品は、React Aria の `Button` か、`Pressable` で包んだ要素にする決まりがある（[Modal](https://react-aria.adobe.com/Modal)）。そのため、ボタンのような見た目だけの部品も、HTML の要素にそのまま書けず、React Aria の部品の上に作ることになる。

### Headless UI

公式サイトの部品の一覧に、ツールチップとトーストが載っていなかった（[Headless UI](https://headlessui.com/)）ので採用しなかった。
