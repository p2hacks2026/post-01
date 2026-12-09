# 発表を作るときは PDF を R2 に保存してから D1 に行を作り、行を作れなかったら PDF を消す

## 状態

有効

## 背景

発表を作るルートは元の PDF を R2 に保存し、発表の行を D1 に作る（[036](036-store-pdf-and-images-in-r2-and-serve-images-through-worker.md)、[055](055-require-pdf-filename-and-page-count-in-presentations.md)）。R2 と D1 は別のサービスで、2つの書き込みを1つのトランザクションにまとめられない。片方だけが成功すると、PDF だけ、または発表の行だけが残る。保存の順と、途中で失敗したときの片付け方を決める必要があった。

前提は次のとおりである。

- PDF のキーは `pdfs/<発表の ID>.pdf` である（[046](046-build-r2-keys-from-presentation-id-and-join-code.md)）。PDF を保存する前に、発表の ID が要る
- 発表の ID は発表を作る関数（`createPresentation`）の中で作っていた（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）
- 参加リンクの文字列がほかの発表と重なったときは、文字列を作り直して挿入し直す。5回続けて重なったら失敗にする（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）
- 一度発行した参加リンクの文字列は、ほかの発表に割り当てない。発表の行を消すと、その文字列は UNIQUE 制約の対象から外れる（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）
- 画面が発表者用の文字列と参加リンクの文字列を受け取るのは、ルートが201を返したときだけである（[040](040-split-api-routes-by-url-kind-and-pass-presenter-token-in-path.md)）

## 決めたこと

- 発表を作るルートは発表の ID を作る、PDF を R2 に保存する、D1 に発表の行を作る、の順に処理する
- R2 への保存に失敗したときは、D1 に行を作らない
- D1 に行を作れなかったときは、保存した PDF を R2 から消す
- どちらの失敗でも、500と `internal_error` を返す（[041](041-return-api-errors-as-status-and-error-code.md)）
- PDF を消す処理も失敗したときは、その失敗を `console.error` で記録し、500と `internal_error` を返す。残った PDF を消す仕組みは作らない
- ルートが発表の ID を作り、発表を作る関数に渡す。ID を作る関数（`newPresentationId`）は `worker/db/presentations.ts` に置く
- 発表を作る関数は ID、元のファイル名、ページ数を必ず受け取る
- PDF を入れ直すルートでの保存の順は、この ADR では決めない

## 理由

### R2 に先に保存する

- R2 への保存に失敗した時点では、D1 に何も書いていない。片付けが要らない
- D1 に行を作れなかったときに消すのは、保存できた PDF のキーである。R2 のドキュメントには、キーがないときの `delete` の動きが書かれていない（[Workers API reference](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)）。この順では、R2 にないキーを消すことがない
- PDF を消す処理も失敗したときに残るのは、どの行からも指されない PDF である。元の PDF を返すルートはない（[034](034-deliver-slides-as-per-page-webp-images.md)）ので、残った PDF は画面から読めない。残った PDF は R2 の保存の容量を使う
- D1 を失敗する形に差し替えてルートを呼ぶと、500が返り、保存した PDF が R2 から消えた。テストで確かめた
- R2 の `put` を失敗する形に差し替えてルートを呼ぶと、500が返り、`presentations` の行は増えなかった。テストで確かめた
- D1 と、R2 の `delete` の両方を失敗する形に差し替えてルートを呼ぶと、500が返った。テストで確かめた
- 送ったバイト列と同じものが `Content-Type` を `application/pdf` として R2 に保存され、日本語、空白、`&` を含むファイル名とページ数が D1 の行に入った。テストで確かめた
- 手元の開発サーバーに、日本語、空白、`&` を含むファイル名を付けて、2ページの PDF を curl で送った。201が返り、D1 の行には送ったファイル名とページ数が入った。R2 から読み出したファイルは、送ったファイルと同じだった
- 同じ開発サーバーに50MBのファイルを送ると201が、50MBを1バイト超えるファイルを送ると413が返った

### 確かめていないこと

- `put` が本文を受け取っている途中で失敗したときに、途中までのオブジェクトが残るかどうかは、ドキュメントに書かれていない。試してもいない。ドキュメントは、R2 の書き込みは強い一貫性を持ち、Promise が解決したあとの読み出しには書いた値が見えると書いている（[Workers API reference](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)）
- PDF を保存してから行を作るまでの間に Worker が止まると、片付けは実行されず、PDF が残ると判断した。試してはいない

### ID をルートが作る

- PDF のキーに ID を使うので、R2 に保存する前に ID を作っておく必要がある
- 本番のコードで発表を作る関数を呼ぶのは、発表を作るルートだけである。このルートは元のファイル名とページ数を必ず受け取っている（[043](043-receive-pdf-as-request-body-and-metadata-in-query.md)）
- 関数が3つの値を必ず受け取る形にすると、3つのどれかを渡していない呼び出しは型エラーになる

## 検討したほかの案

### D1 に行を作ってから R2 に保存する

R2 への保存に失敗したときに、発表の行を消すことになる。行を消すと、参加リンクの文字列が UNIQUE 制約の対象から外れる。発行した文字列を残す方法は決めていない（[039](039-identify-presentation-by-internal-id-and-resolve-urls-in-d1.md)）。PDF を送っている間は、PDF のない発表の行が D1 にある。行を消す処理も失敗すると、PDF のない発表が URL から引ける形で残る。採用しなかった。

### `presentations` に PDF を保存したことを表す列を足す

行を先に作り、PDF を保存したあとで列の値を変える案である。片付けに失敗しても、列の値で PDF のない発表を見分けられる。列が1つ増え、発表を引くすべての処理が列を確かめることになる。採用しなかった。

### 発表を作る関数の中で R2 に保存する

ID を作る処理を、発表を作る関数の中に置いたままにできる。`worker/db/` のコードが R2 を読み書きすることになる。採用しなかった。

### 行を作ってから、ファイル名とページ数を `UPDATE` で書く

発表を作る関数を変えずに済む。D1 への書き込みが2回になり、その間で失敗すると、ファイル名とページ数のない発表が残る。採用しなかった。
