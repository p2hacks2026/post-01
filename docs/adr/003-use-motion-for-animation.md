# アニメーションには Motion を使い、作り込む演出は演出コンポーネントに閉じ込める

## 状態

有効

## 背景

リアクションは、届くたびに画面に追加され、表示が終わると消える。この出入りに動きを付けたい。加えて、複数の要素を時間軸で組み合わせた演出を作る可能性がある。

## 決めたこと

- アニメーションのライブラリは Motion を使う
- 時間軸で作り込む演出は、1 つの演出コンポーネントに閉じ込める。演出コンポーネントの外からは、props と完了の通知だけが見えるようにする
- Motion で書きにくい演出（タイムラインの巻き戻しや入れ子、文字の分割、SVG の変形など）が出たら、その演出コンポーネントの中だけ GSAP で書く。それまで GSAP は入れない
- 同じ要素を Motion と GSAP の両方で動かさない

## 理由

- Motion の `AnimatePresence` は、React のツリーから要素が外れるときの動きを書ける（[AnimatePresence](https://motion.dev/docs/react-animate-presence)）。リアクションの出入りをそのまま書ける
- Motion でも、手順の配列を渡してタイムラインとして再生できる（[Timeline sequences](https://motion.dev/docs/timeline-sequences)）
- 演出を 1 つのコンポーネントに閉じ込めておけば、中身を GSAP に書き換えても、使う側のコードは変わらない

## 検討したほかの案

### GSAP だけを使う

React の状態に合わせて出入りする要素では、要素を外すタイミングを自分で管理することになるので採用しなかった。ライセンスは OSS のものではなく、独自のものである（[Standard License](https://gsap.com/community/standard-license/)）。

### anime.js

時間軸で動きを組む用途が GSAP と重なり、GSAP より優先する理由がなかったので採用しなかった。
