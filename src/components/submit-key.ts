// 日本語の変換を確定する Enter は、Safari では isComposing が false で届き、keyCode が 229 になる
export function isSubmitKey(event: { key: string; isComposing: boolean; keyCode: number }) {
  return event.key === "Enter" && !event.isComposing && event.keyCode !== 229;
}
