// HTML 出力の md の「ファイル」で決まっている、スライドの画像の長辺の上限
export const MAX_LONG_SIDE_PX = 1280;
const WEBP_QUALITY = 0.8;

export type Size = { width: number; height: number };

// 縦横の比を保ったまま、長辺を maxLongSide までに縮めた大きさ。小さい画像は大きくしない
export function fitWithin({ width, height }: Size, maxLongSide: number): Size {
  const scale = Math.min(1, maxLongSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result as string));
    reader.addEventListener("error", () => reject(reader.error ?? new Error("FileReader failed")));
    reader.readAsDataURL(blob);
  });
}

// url の画像を長辺 MAX_LONG_SIDE_PX までに縮め、WebP の data URL にする
export async function slideImageToDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET slide image failed: ${res.status}`);
  const bitmap = await createImageBitmap(await res.blob());
  try {
    const { width, height } = fitWithin(bitmap, MAX_LONG_SIDE_PX);
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2d context is unavailable");
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await canvas.convertToBlob({ type: "image/webp", quality: WEBP_QUALITY });
    // WebP を書き出せないブラウザーはほかの形式で返す
    if (blob.type !== "image/webp") throw new Error(`Encoded as ${blob.type}, not WebP`);
    return await blobToDataUrl(blob);
  } finally {
    bitmap.close();
  }
}
