// 「！」の文章は改行できないので、貼り付けた改行は空白にする
export function replaceLineBreaks(value: string): string {
  return value.replace(/\r\n|\r|\n/g, " ");
}
