// 終了操作の待ち状態と二重押下を防ぐ。
// 成功時は WebSocket で画面が切り替わるまで待ち表示を解かず、失敗時だけ解除して再試行できるようにする
export class EndPresentation {
  private pending = false;

  constructor(private readonly onPendingChange: (pending: boolean) => void) {}

  async run({
    onBeforeSend,
    send,
    onFailure,
  }: {
    onBeforeSend?: () => void;
    send: () => Promise<{ status: number }>;
    onFailure: () => void;
  }) {
    if (this.pending) return;
    this.pending = true;
    this.onPendingChange(true);
    let succeeded = false;
    try {
      onBeforeSend?.();
      const response = await send();
      if (response.status === 200) {
        succeeded = true;
      } else {
        onFailure();
      }
    } catch {
      onFailure();
    } finally {
      if (!succeeded) {
        this.pending = false;
        this.onPendingChange(false);
      }
    }
  }
}
