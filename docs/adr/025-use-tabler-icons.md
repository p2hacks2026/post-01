# アイコンは Tabler Icons を使う

## 状態

有効

## 背景

画面で使うアイコンのライブラリを決める必要があった。Figma のデザインには再生や出力のアイコンが絵として置かれているが、どのライブラリのものかは書かれていなかった。

## 決めたこと

- アイコンは [Tabler Icons](https://tabler.io/icons) を使う。React からは `@tabler/icons-react` のコンポーネント（`IconPlayerPlay` など）を import して使う
- 大きさと色は Tailwind CSS のクラスで指定する。大きさは `size-*`、色は `text-*` にする。`size` と `color` の props は使わない

```tsx
<IconPlayerPlay className="size-8 text-secondary" />
```

色を `text-*` で指定できるのは、アウトラインのアイコンの線の色が既定で `currentColor` になるからである。`className` は描画される `<svg>` に付く（[README](https://github.com/tabler/tabler-icons/blob/main/packages/icons-react/README.md)）。props を使わないのは、色をテーマ変数を通して指定する決まり（[003](003-style-with-tailwind-css.md)）にそろえるためである。

## 理由

- デザインの担当者と相談して、Tabler Icons を使うことにした
- 大きさと色を Tailwind CSS のクラスで指定できることを、開発サーバーの画面で確かめた
