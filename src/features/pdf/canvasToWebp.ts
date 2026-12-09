const WEBP_QUALITY = 0.8;

// WebP を書き出せないブラウザーでは、toBlob が PNG を返す。呼んだ側が Blob の type で見分ける
export function canvasToWebp(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("canvas.toBlob returned null"))),
      "image/webp",
      WEBP_QUALITY,
    );
  });
}
