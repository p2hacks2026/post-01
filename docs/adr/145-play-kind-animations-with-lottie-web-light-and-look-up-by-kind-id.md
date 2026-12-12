# 「！」の種類のアニメーションは lottie-web の軽いビルドで再生し、JSON は種類の ID から引く

## 状態

有効

## 背景

「！」が置かれたときに、種類のキャラクターのアニメーションをスライドの上に出すことになった。アニメーションはデザインの担当者が Lottie の JSON で作った。スライドの上に出す6件は、どれも 400×500 の画面、30コマ毎秒の45コマ（1.5秒）で、式（expressions）を使っていない。

Lottie を再生するライブラリ、JSON の置き場所、種類の ID から JSON を引く形、消えるまでの時間の決め方を決める必要があった。発表画面に映る画面では、毎秒30件まで始め、同時に50件ほどが再生されることがある。コメント画面も同じライブラリと JSON を使う。

## 決めたこと

- Lottie は [lottie-web](https://github.com/airbnb/lottie-web) の、SVG だけで描く軽いビルド（`lottie-web/build/player/lottie_light`）で再生する
- JSON は `src/features/exclamation/animations/<種類の ID>.json` に置く。デザインの担当者から受け取ったファイルを、名前だけ変えてそのまま置き、整形の対象から外す
- `src/features/exclamation/kind-animations.ts` に、種類の ID から JSON を引く対応表 `EXCLAMATION_KIND_ANIMATIONS` を置く。型は `Record<ExclamationKindId, …>` で、値は import した JSON の中身である
- 再生は `src/features/exclamation/KindAnimation.tsx` の部品にまとめる
- 消えるまでの時間は JSON のコマ数とコマの速さから種類ごとに求める（`animationDurationMs`）。受け取ったときに、この時間で消す時刻を決める
- 同時に出す数の上限（毎秒30件、同時50件）は `src/features/exclamation/animation-limits.ts` に置き、映る画面とコメント画面で使う

```tsx
<KindAnimation kind={kind} style={{ width, height }} />
```

映る画面では、点は JSON に描かれた点を使い、コードでは描かない。キャラクターの大きさ（四角の幅 48px）、名前の文字（24px）、名前とキャラクターの間（8px）は、デザインの担当者と検討して決めた。点は四角と一緒に縮むので、直径は約12px になり、これまでの 22px より小さくなる。

種類を足すときは、定義に種類を足し、JSON を置き、対応表に足す。種類のアイコン（[059](059-put-exclamation-kind-icons-as-svg-in-features-and-look-up-by-kind-id.md)）と同じ形である。

## 理由

- 6件の JSON を、軽いビルドで6種類とも描けることを、手元のブラウザーで確かめた
- SVG で描くので、映写の大きさに広げてもくっきり出る。canvas で描く案では、同時に出す数だけ canvas が要る
- 軽いビルドは式を使う JSON を描けない。今の6件は式を使っていないので、このビルドで足りる
- コメント画面では、アニメーションを途中で止めて、あとで続きを再生する。lottie-web は、コマを指定して止めることも、区間を再生することもできる
- JSON の中身を import すると、届いた瞬間に再生でき、取得を待たない。6件で約95KB ある。ビルドで確かめると、JSON と lottie-web は映る画面のチャンクにだけ入った
- 長さを JSON から求めると、状態の更新が受け取った時刻だけで決まり、テストで確かめられる
- 上限は 16:9 のスライドに流して比べて決めた。毎秒の上限を外すと描画が落ちかけたので、毎秒30件にした
- 依存パッケージのライセンスは Vite の `build.license` が `/licenses.md` に自動で載せるので、手で書き足す必要はない

## 検討したほかの案

### `@lottiefiles/dotlottie-web`

canvas と WASM で描く。WASM の置き場所を決める必要があり、同時に出す数だけ canvas が要るので採用しなかった。

### `lottie-react`

中身は lottie-web で、React の部品として使える。コメント画面で止めたり続けたりするには、結局 lottie-web を直接使うことになるので採用しなかった。

### JSON を URL の対応表にし、画面を開いたときに先読みする

059 のアイコンと同じ形になる。初回に取得を待つことがあり、長さを求めるにも中身を読む必要があるので採用しなかった。

### 再生が終わった知らせで消す

画面の部品が消す時刻を決めることになり、状態の更新をテストで確かめにくくなるので採用しなかった。
