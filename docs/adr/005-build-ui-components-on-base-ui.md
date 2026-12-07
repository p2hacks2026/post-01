# UI の部品は Base UI の上に自作し、Figma のコンポーネントと 1 対 1 で作る

## 状態

有効

## 背景

ダイアログ、メニュー、ツールチップのような部品を、どのライブラリで作るかを決める必要があった。実装は Figma のデザインに忠実にしたい。そのために、Figma の構造と実装の構造が対応することを重視する。スタイルは Tailwind CSS で書く（[004](004-style-with-tailwind-css.md)）。

## 決めたこと

UI の部品は、Base UI（`@base-ui/react`）の上に自分たちで作る。見た目が付いた部品集は使わない。

- 開閉、フォーカスの管理、キーボード操作が要る部品（ダイアログ、ポップオーバー、メニュー、ツールチップ、トースト、トグル）は Base UI で作る
- 見た目だけの部品（ボタン、カードなど）は、HTML の要素に Tailwind CSS で書く
- 部品は Figma のコンポーネントと 1 対 1 で作り、名前と、プロパティの名前・選択肢を Figma とそろえる
- Base UI にない部品が要るようになったら、その部品だけ別のライブラリで作ることを検討する

部品の見た目とバリアントを、最初から自分たちで書くことになる。

## 理由

- Base UI は見た目を持たない（[Quick start](https://base-ui.com/react/overview/quick-start)）。見た目が付いた部品を Figma に合わせて書き直す手間がない
- 使う予定の部品（Dialog、Alert Dialog、Popover、Menu、Tooltip、Toast、Toggle、Toggle Group、Field）がそろっている（[llms.txt](https://base-ui.com/llms.txt)）
- 部品が Trigger、Backdrop、Popup のように細かく分かれていて、`render` で描画する要素を差し替えられる（[Composition](https://base-ui.com/react/handbook/composition)）。細かい部品がそれぞれ 1 つの DOM 要素になり、Figma のレイヤーと対応させやすいとみている。1 つの部品が 1 つの DOM 要素になるという記載は、ドキュメントでは確かめていない
- 開閉の動きは、開くときと閉じるときに付く属性（`data-starting-style`、`data-ending-style`）に CSS の transition を書けばよく、動きが終わるまで DOM から外れない。Motion と組み合わせる方法もドキュメントにある（[Animation](https://base-ui.com/react/handbook/animation)）
- ポップオーバーの位置の基準を、トリガー以外の要素や仮想の要素にできる（[Popover](https://base-ui.com/react/components/popover) の `Positioner` の `anchor`）。スライド上の任意の位置にコメントの吹き出しを出すときに使えるとみている。動かして確かめてはいない

## 検討したほかの案

### shadcn/ui

見た目が付いた部品をコピーして使う形なので、Figma のデザインに合わせるには見た目を書き直すことになる。Figma に忠実に実装するには、見た目を持たない部品から作る方が手間が少ないと判断して採用しなかった。

### React Aria Components

専用の `Button` と `onPress` で、マウス・タッチ・キーボードの違いをそろえる（[Button](https://react-aria.adobe.com/Button)）。日付の入力、色の選択、ドラッグ＆ドロップの部品もある（[DatePicker](https://react-aria.adobe.com/DatePicker)、[ColorPicker](https://react-aria.adobe.com/ColorPicker)、[Drag and Drop](https://react-aria.adobe.com/dnd)）。対象が PC だけで、これらの部品を使う予定がないので、強みが出る場面が少ないと判断して採用しなかった。

### Radix Primitives

詳しい比較はしていない。

### Ark UI

React のほかに Solid、Vue、Svelte にも対応している（[llms.txt](https://ark-ui.com/llms.txt)）。React だけで使うので、採用する理由がなかった。詳しい比較はしていない。

### Headless UI

公式サイトの部品の一覧に、ツールチップとトーストが載っていなかった（[Headless UI](https://headlessui.com/)）ので採用しなかった。
