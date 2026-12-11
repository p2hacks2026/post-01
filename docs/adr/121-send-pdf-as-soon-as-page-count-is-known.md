# ページ数が分かったら PDF を送る

## 状態

有効

## 背景

発表者のブラウザーは PDF の各ページを画像にする（[035](035-generate-slide-images-in-presenter-browser-with-pdfjs.md)）。これまでは全ページを描き終えてから PDF を送り、その応答を受けてから画像を送っていた。手元の開発サーバーでは40ページを描き終えるまでに約4.4秒かかった。

## 決めたこと

取り込みでも差し替えでも、ブラウザーはページ数が分かった時点で PDF を送り、並行してページを描く。サーバーが PDF を受け付けたら、描けたページから画像を送る。描けないページがあれば完了を送らない。

## 理由

PDF を送って応答を待つ間にもページを描ける。途中で描画に失敗すると、送信済みの PDF と画像がサーバーに残る。新しい発表は全ページがそろうまで開けず、差し替え中は前の版が開く（[082](082-receive-slide-images-per-slide-and-use-them-after-all-pages-are-stored.md)、[083](083-replace-pdf-into-new-slides-version-and-switch-when-images-complete.md)）。

## 検討したほかの案

### 全ページを描いてから PDF を送る

描けないページを含む PDF を送らずに済むが、最初の送信まで全ページ分の描画時間がかかる。
