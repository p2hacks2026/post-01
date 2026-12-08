# API のルートは URL の種類ごとに分け、発表者用の文字列はパスで渡す

## 状態

有効

## 背景

発表を開く URL は発表者用 URL、参加リンク、表示用 URL の3種類で、URL の文字列から発表を引く関数は種類ごとに分けてある（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。発表者用の文字列を API の操作でどう渡すかは決めていなかった（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。操作は HTTP で送り、WebSocket は配信に使う（[021](021-send-operations-over-http-and-deliver-over-websocket.md)）。フロントエンドは Hono RPC で API を呼ぶ（[008](008-build-api-with-hono.md)）。

API には次の条件がある。

- 台本を返す相手は発表者用 URL を開いた画面だけにする
- 参加リンクと表示用 URL を開いた画面への応答に、発表者用の文字列を入れない
- スライドは画像で配信し、画像の URL は PDF を取り込むたびに変わる（[034](034-deliver-slides-as-per-page-webp-images.md)、[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。R2 のキーの付け方は決めていない（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）

決める必要があったのは次の4つである。

- ルートのパスの分け方と、発表者用の文字列の渡し方
- 発表者用の応答に、参加リンクと表示用 URL をどう入れるか
- 応答に、スライドの画像の URL をどう入れるか
- スライドを切り替える先の指定のしかた

## 決めたこと

ルートを次のように置く。

| 操作 | メソッドとパス |
| --- | --- |
| 発表を作る | `POST /api/presentations` |
| 発表者用の文字列から発表を引く | `GET /api/presenter/:presenterToken` |
| 表示用 URL の文字列から発表を引く | `GET /api/screen/:joinCode` |
| 参加リンクの文字列から発表を引く | `GET /api/join/:joinCode` |
| 開始する、終了する | `POST /api/presenter/:presenterToken/start`、`POST /api/presenter/:presenterToken/end` |
| スライドを切り替える | `PUT /api/presenter/:presenterToken/current-slide` |
| 台本を保存する | `PUT /api/presenter/:presenterToken/scripts/:slideNumber` |
| 「！」を送る | `POST /api/join/:joinCode/exclamations` |
| 「！」の一覧を返す | `GET /api/presenter/:presenterToken/exclamations`、`GET /api/join/:joinCode/exclamations` |
| WebSocket でつなぐ | `GET /api/presenter/:presenterToken/ws`、`GET /api/screen/:joinCode/ws`、`GET /api/join/:joinCode/ws` |

- ルートは URL の種類ごとに `presenter`、`screen`、`join` に分け、`worker/routes/` に種類ごとのファイルを置く
- 発表者用の文字列はパスで渡す。発表者だけができる操作は `/api/presenter/:presenterToken` の下に置く
- 発表を引いたときの応答の型は URL の種類ごとに分け、`shared/presentation.ts` に置く。台本は発表者用の型にだけ入れる
- 発表者用の応答と発表を作ったときの応答には、URL ではなく参加リンクの文字列を入れる。発表を作ったときの応答には発表者用の文字列も入れる。画面は `shared/paths.ts` の関数で URL のパスを作る
- スライドの画像の URL はスライドごとに一覧用と表示用の URL を持つ配列で返す。画面は URL をそのまま使い、URL を組み立てない
- スライドを切り替える先はスライド番号で指定する
- スライドの画像を保存するルートと PDF を入れ直すルートの入力の形、画像を返すルートのパスは、この ADR では決めない

## 理由

### 発表者用の文字列の渡し方

- Hono RPC のドキュメントによると、パスの引数はクライアントから `param` で渡す（[RPC](https://hono.dev/docs/guides/rpc)）。`AppType` から作ったクライアントで、パスの引数と本文の型が推論されることを、型チェックで確かめた
- MDN によると、ブラウザーの `WebSocket` のコンストラクターが受け取るのは URL とサブプロトコルである。リクエストのヘッダーを指定する引数は書かれていない（[WebSocket()](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket/WebSocket)）。パスで渡す形なら、HTTP の操作と WebSocket で同じ渡し方になる
- 発表者用 URL のページのパスは発表者用の文字列を含む（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。API のパスに入れても、URL に文字列が出ることは変わらないと判断した
- 発表を引く関数は URL の種類ごとに分かれている（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。発表者用のパスに参加リンクの文字列を渡して WebSocket をつなごうとすると、404が返り、Durable Object が作られないことを、テストで確かめた

### 応答の形

- 応答に `shared/` の型を付けて `c.json()` で返すと、クライアントで推論した応答の型と `shared/` の型が互いに代入できることを、型チェックで確かめた
- 表示用と聴取者用の応答の型に、台本、参加リンクの文字列、発表者用の文字列のキーがないことを、型チェックで確かめた
- URL のパスの形は決めてある（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。参加リンクの文字列は画面に区切って出すためにも要る。URL だけを返すと、画面が URL から文字列を取り出すことになる
- R2 のキーの付け方は決めていない（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)）。画面が URL をそのまま使う形なら、キーの付け方が決まっても応答の型は変わらない
- URL を1つ60文字とすると、100ページの発表で応答は約12KB増える。URL の長さは決まっていないので、推測である

### スライドを切り替える先の指定

- 発表者用 URL は複数の画面で開ける。スライド番号で指定すれば、同じ操作が2つの画面から届いても、送り直されても、現在のスライドは同じになると判断した。実装して確かめてはいない

## 検討したほかの案

### 発表者用の文字列を Authorization ヘッダーで渡す

API の URL に発表者用の文字列が出ない。発表が見つからないことと、発表者でないことを、別の応答にできる。ブラウザーの `WebSocket` ではヘッダーを指定できないので、WebSocket だけ別の渡し方が要る。採用しなかった。

### 発表者用の文字列を JSON の本文で渡す

本文のない GET と WebSocket では使えない。採用しなかった。

### 応答に URL のパスか、完全な URL を入れる

画面は受け取った値をそのまま使える。参加リンクの文字列も別に返す必要があり、同じ情報を2つの形で返すことになる。採用しなかった。

### ページ数と、取り込みのたびに変わる値を返し、画面が画像の URL を組み立てる

応答が小さくなる。URL の形を、R2 のキーの付け方より先に決めることになる。採用しなかった。

### スライドを切り替える先を「次へ」「前へ」で指定する

画面は現在のスライドの番号を知らなくても操作を送れる。同じ「次へ」が2つの画面から届くと、2枚進む。採用しなかった。
