# デザインの確認用に Storybook を置く

## 状態

置き換え済み（[027-write-screen-stories-only-for-states-hard-to-reproduce.md](027-write-screen-stories-only-for-states-hard-to-reproduce.md) を参照）

## 背景

デザインの担当者が、部品、アニメーション、画面を、開発環境を作らずに確認できるようにしたい。

## 決めたこと

- Storybook を置く。ビルドした静的ファイルを公開し、URL を知っていればログインなしで開けるようにする
- stories は、部品、アニメーション、画面の 3 種類を書く
- 画面のコンポーネントは、「表示する部分」と「サーバーにつなぐ部分」に分けて書く。表示する部分は、状態とハンドラーを props で受け取って描くだけにする

## 理由

- Storybook の Controls で、props を画面上で変えて結果をすぐに見られる（[Controls](https://storybook.js.org/docs/essentials/controls)）
- 画面を「表示する部分」と「サーバーにつなぐ部分」に分けておくと、stories では表示する部分に偽の状態を渡すだけで画面を出せる
- Storybook は静的ファイルなので、公開しても、外から書き込まれるものがない
