# フロントエンドのコードは、ルート、画面、機能、部品の 4 つの層に分ける

## 状態

有効

## 背景

フロントエンドのコードは `src/` に置く（[011](011-split-code-into-src-and-worker.md)）。`src/` の中の分け方を決める必要があった。

前提になった決定は次のとおりである。

- ルーティングには TanStack Router を使う（[002](002-build-frontend-as-vite-react-spa.md)）
- UI の部品は Figma のコンポーネントと 1 対 1 で作る（[004](004-build-ui-components-on-base-ui.md)）
- 画面のコンポーネントは「表示する部分」と「サーバーにつなぐ部分」に分ける（[005](005-review-ui-with-storybook.md)）

画面の主な処理は、PDF の描画、発表者の操作との同期、リアクションの表示である（[002](002-build-frontend-as-vite-react-spa.md)）。

## 決めたこと

`src/` の下を次のように分ける。

| ディレクトリ | 置くもの |
| --- | --- |
| `src/routes/` | TanStack Router のルート。URL に関すること（パス、パスのパラメーターと search params、リダイレクト、複数の画面に共通の枠）だけを書く |
| `src/screens/` | 画面。画面ごとに「サーバーにつなぐ部分」と「表示する部分」を置く |
| `src/features/` | 機能。PDF の描画、同期、リアクションのように、機能ごとにディレクトリを作る |
| `src/components/` | Figma のコンポーネントと 1 対 1 の部品 |
| `src/styles/` | Tailwind CSS の `@theme` を書いた CSS |

- import の向きは `routes` → `screens` → `features` → `components` の一方向にする
- `screens` のコードは URL を知らない。`Route.useParams()` のようなルーターの関数は `routes` のファイルで呼び、読んだ値を画面に props で渡す
- `features` の中のディレクトリどうしは import しない。複数の機能を組み合わせるのは `screens` にする
- Figma にコンポーネントとしてあるものは `components` に置く。`features` には、その機能だけで使う hooks と表示用のコンポーネントを置く
- stories は、対象のコンポーネントと同じディレクトリに置く

層が 4 つあるので、画面が少ないうちは `routes` のファイルが `screens` を呼ぶだけの短いものになる。

## 理由

- PDF の描画、同期、リアクションは、複数の画面で使うと推測している。機能ごとにディレクトリを分けておくと、画面から同じ機能を呼べる。Figma の仕様書で画面の一覧は確かめていない
- 機能ごとにディレクトリが分かれるので、機能ごとに担当を分けたときに、触るディレクトリが重ならない
- import の向きを一方向にすると、機能どうしが互いに依存しない
- 同じ画面を複数のパスから出す場面があるかもしれない。画面が URL を知らなければ、それぞれのルートが自分のパスから値を読み、同じ画面に props で渡せる
- `src/routes/` の中はファイル名が URL になる。画面のファイルを `src/screens/` に置くと、stories や画面専用のコンポーネントの名前を自由に付けられる

## 検討したほかの案

### 層だけで分ける

`features` を作らず、hooks を `src/hooks/` にまとめる案である。ディレクトリは少なくなるが、PDF の描画、同期、リアクションのコードが同じディレクトリに混ざるので採用しなかった。

### ルートのファイルの隣に画面のコードを置く

TanStack Router は、`-` で始まるファイルとフォルダーをルートとして扱わない（[File Naming Conventions](https://tanstack.com/router/latest/docs/framework/react/routing/file-naming-conventions)）。これを使って、画面のコードを `src/routes/` の中に置く案である。複数の画面で使う機能の置き場所が `src/routes/` の外に別に要るので、採用しなかった。
