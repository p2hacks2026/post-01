# 参加リンクの QR コードは qrcode.react の QRCodeSVG で描く

## 状態

有効

## 背景

発表画面に映る画面の準備中の表示に、参加リンクを開く QR コードを出すことになった（[Figma のフレーム](https://www.figma.com/design/Q1bNqDEKg0U8Md28SMzcVb/?node-id=979-1244)）。フレームは QR コードの場所と大きさだけを示し、作り方は実装で決めることになっていた。

QR コードの符号化（誤り訂正、マスクの選択など）は自前では書かず、ライブラリを使う。会場のスクリーンに大きく映すので、どの大きさでも輪郭のぼけない形で描きたい。

## 決めたこと

- [qrcode.react](https://github.com/zpao/qrcode.react) 4.x の `QRCodeSVG` で、参加リンクの URL を QR コードにする。描画は React の `<svg>` で行う
- 周りの余白（クワイエットゾーン）は規格どおり4セル分を `marginSize={4}` で取る。白い角丸の枠はこの余白を含めた大きさにする
- 誤り訂正のレベルはライブラリの既定の `L` のままにする。スクリーンに映すだけで汚れや欠けがないので、セルの数が少なく、1セルが大きくなる方を選んだ

## 理由

- React の部品として使え、`<svg>` を返すので、スクリーンの大きさに合わせて拡大しても輪郭がぼけない。大きさは CSS で決められる
- 依存がない。符号化は [Nayuki の QR Code generator](https://www.nayuki.io/page/qr-code-generator-library) を同梱している
- peer dependency が React 19 を含む（`^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0`）。型定義を同梱している
- 比べた React 向けのライブラリの中で、最も使われている。2026-12-02 から 2026-12-08 の週の npm のダウンロード数は約1689万回で、react-qr-code は約424万回だった
- 手元で、描いた QR コードを [zxing-cpp](https://github.com/zxing-cpp/zxing-cpp) で読み、参加リンクの URL が得られることを確かめた

## 検討したほかの案

### react-qr-code

React の部品として `<svg>` を返す点は同じである。依存に qrcode-generator と prop-types を持ち、peer dependency が `react: "*"` で、対応する React のバージョンを示していない。qrcode.react で足りるので採らなかった。

### qrcode（node-qrcode）

最もダウンロードの多い QR コードのライブラリだが、React の部品ではなく、文字列の SVG か data URL か canvas を作る。React で出すには `<img>` の data URL にするか、文字列を HTML として差し込む必要がある。依存に CLI のための yargs と、PNG のための pngjs を持つ。

### uqr

依存がなく小さいが、バージョンが 0.1.x で、API が固まっていない。出力は文字列の SVG かセルの二次元配列で、React で出すには qrcode と同じく文字列を差し込むか、セルを自分で描く必要がある。
