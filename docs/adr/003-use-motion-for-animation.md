# アニメーションには Motion を使い、作り込む演出は演出コンポーネントに閉じ込める

## 状態

有効

## 背景

リアクションは、届くたびに画面に追加され、表示が終わると消える。この出入りに動きを付けたい。加えて、ユーザー体験のために、複数の要素を時間軸で組み合わせた演出を作る可能性がある。そのときに書き直しが少ない構成にしておきたい。

## 決めたこと

アニメーションのライブラリは Motion を使う。

- React の状態に合わせて出入りする要素（リアクション、コメントの吹き出し、パネルの開閉）は、Motion の `AnimatePresence` で書く
- 時間軸で作り込む演出は、1 つの演出コンポーネントに閉じ込める。演出コンポーネントの外からは、props と完了の通知だけが見えるようにする
- 演出コンポーネントの中身は、最初は Motion のシーケンスで書く。次のどれかに当たった演出だけ、そのコンポーネントの中を GSAP で書く
  - タイムラインの入れ子、巻き戻し、速度の変更、ラベルでの位置の指定が要る
  - 文字の分割、SVG の変形、軌道に沿った移動のように、GSAP のプラグインにある表現が要る
  - canvas に描いたものを動かす
- 同じ要素を Motion と GSAP の両方で動かさない

GSAP は、上の条件に当たる演出が出るまで入れない。GSAP を入れると、アニメーションのライブラリを 2 つ持つことになる。

## 理由

- Motion の `AnimatePresence` は、React のツリーから要素が外れるときの動きを書ける（[AnimatePresence](https://motion.dev/docs/react-animate-presence)）。リアクションの出入りをそのまま書ける
- Motion の `animate` は、手順の配列を渡すとタイムラインとして再生する。開始位置は、絶対時間、直前の手順からの相対、ラベルで指定できる（[Timeline sequences](https://motion.dev/docs/timeline-sequences)）
- Motion のライセンスは MIT（[LICENSE](https://github.com/motiondivision/motion/blob/main/LICENSE.md)）
- 演出を 1 つのコンポーネントに閉じ込めておけば、中身を Motion から GSAP に書き換えても、使う側のコードは変わらない
- GSAP のタイムラインは、ラベル、入れ子、`reverse()`、`progress()`、`timeScale()` に対応している（[Timeline](https://gsap.com/docs/v3/GSAP/Timeline/)）。React では `useGSAP` の中で作ったアニメーションが、アンマウントのときに自動で元に戻される（[GSAP と React](https://gsap.com/resources/React/)）

## 検討したほかの案

### GSAP だけを使う

React の状態に合わせて出入りする要素では、要素を外すタイミングを自分で管理することになるので採用しなかった。ライセンスは OSS のものではなく Webflow の独自のもので、Webflow と競合するノーコードのアニメーション作成ツールでの利用などに制限がある（[Standard License](https://gsap.com/community/standard-license/)）。

### anime.js

時間軸で動きを組む用途が GSAP と重なり、GSAP より優先する理由がなかったので採用しなかった。ライセンスは MIT（[LICENSE](https://github.com/juliangarnier/anime/blob/master/LICENSE.md)）。React で使うときは、`useEffect` の中でスコープを作り、後片付けを自分で書く（[Using with React](https://animejs.com/documentation/getting-started/using-with-react)）。

### CSS と Web Animations API だけで書く

届いた内容によって動きを変えることと、要素の出入りに動きを合わせることを自分で書くことになるので採用しなかった。詳しい比較はしていない。
