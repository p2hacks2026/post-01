# 画面の stories は、Preview では出しにくい状態がある画面にだけ書く

## 状態

有効

## 背景

デザインの確認用に Storybook を置き、stories は部品、アニメーション、画面の 3 種類を書くと決めていた（[005](005-review-ui-with-storybook.md)）。画面は「表示する部分」と「サーバーにつなぐ部分」に分け、stories は表示する部分に書く（[014](014-name-screen-files-screen-and-screen-container.md)）。

一方で、PR ごとに Workers Previews で確認用の環境ができ、マージ前の画面を本物の Worker で開ける（[016](016-deploy-main-to-production-and-preview-each-pull-request.md)）。全部の画面に stories を書くかを決め直す必要があった。

## 決めたこと

- Storybook を置く。ビルドした静的ファイルを公開し、URL を知っていればログインなしで開けるようにする
- 部品とアニメーションの stories は書く
- 画面の stories は、Preview で開いても出しにくい状態がある画面にだけ書く。出しにくい状態とは、サーバーの状態やほかの参加者の操作がないと出ない状態のことで、発表中の同期、リアクションがたくさん届いたとき、接続が切れたときなどが当たる
- 出しにくい状態がない画面は、PR ごとの Preview で確かめる
- 画面のコンポーネントは、stories を書くかどうかにかかわらず「表示する部分」と「サーバーにつなぐ部分」に分けて書く。表示する部分は、状態とハンドラーを props で受け取って描くだけにする

画面ごとに stories を書くかどうかを判断することになるので、「全部の画面に書く」より決まりが分かりにくくなる。

## 理由

- Storybook の Controls で、props を画面上で変えて結果をすぐに見られる（[Controls](https://storybook.js.org/docs/essentials/controls)）
- 出しにくい状態がない画面は、Preview で本物の画面を開けば確かめられる。stories を書いても Preview で見るのと変わらない画面に、偽の props を作って保つ手間をかけない
- 同期やリアクションの状態は、Preview では複数の端末から操作しないと出ない。stories なら、表示する部分に偽の状態を渡すだけで出せる。これらの画面はまだ作っていないので、Preview で出しにくいことは推測である
- 画面を 2 つの部分に分けておけば、あとで stories が要ると分かったときに、表示する部分に stories を足すだけで済む
- Storybook は静的ファイルなので、公開しても、外から書き込まれるものがない

## 検討したほかの案

### 全部の画面に stories を書く

[005](005-review-ui-with-storybook.md) の決定である。Preview で見るのと変わらない画面にも偽の props を作って保つ手間がかかるので、採用しなかった。

### 画面には stories を書かず、部品とアニメーションだけにする

同期やリアクションの状態を、デザインの担当者が開発環境を作らずに確かめる手段がなくなるので、採用しなかった。
