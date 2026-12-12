// 開始・発表に戻る操作の待ち状態と二重押下を防ぐ。
// 成功時は WebSocket で画面が切り替わるまで待ち表示を解かず、失敗時だけ解除して再試行できるようにする
export class StartPresentation {
  private pending = false;

  constructor(private readonly onPendingChange: (pending: boolean) => void) {}

  async run({
    openDisplay,
    flushScripts,
    send,
    onFailure,
  }: {
    openDisplay: () => void;
    flushScripts: () => Promise<boolean>;
    send: () => Promise<{ status: number }>;
    onFailure: () => void;
  }) {
    if (this.pending) return;
    this.pending = true;
    this.onPendingChange(true);
    let succeeded = false;
    try {
      openDisplay();
      if (!(await flushScripts())) return;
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
