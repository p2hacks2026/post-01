type ScriptSaverOptions = {
  save: (slideIndex: number, script: string) => Promise<void>;
  delayMs: number;
  onFailedChange: (failed: boolean) => void;
};

// スライドごとに、入力が delayMs 止まってから最新の台本を保存する。
// 同じスライドの保存は 1 つずつ送るので、古い保存が新しい保存のあとに届かない。
// 保存に失敗した台本は手元に残し、次の入力か flush でもう一度送る
export function createScriptSaver({ save, delayMs, onFailedChange }: ScriptSaverOptions) {
  const pending = new Map<number, string>();
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const inFlight = new Map<number, Promise<void>>();
  const failed = new Set<number>();

  function setFailed(slideIndex: number, value: boolean) {
    const before = failed.size > 0;
    if (value) failed.add(slideIndex);
    else failed.delete(slideIndex);
    if (failed.size > 0 !== before) onFailedChange(failed.size > 0);
  }

  function send(slideIndex: number): Promise<void> {
    clearTimeout(timers.get(slideIndex));
    timers.delete(slideIndex);
    const running = inFlight.get(slideIndex);
    if (running) return running.then(() => send(slideIndex));
    const script = pending.get(slideIndex);
    if (script === undefined) return Promise.resolve();
    pending.delete(slideIndex);
    const saving = save(slideIndex, script)
      .then(
        () => setFailed(slideIndex, false),
        () => {
          if (!pending.has(slideIndex)) pending.set(slideIndex, script);
          setFailed(slideIndex, true);
        },
      )
      .finally(() => inFlight.delete(slideIndex));
    inFlight.set(slideIndex, saving);
    return saving;
  }

  return {
    change(slideIndex: number, script: string) {
      pending.set(slideIndex, script);
      clearTimeout(timers.get(slideIndex));
      timers.set(
        slideIndex,
        setTimeout(() => void send(slideIndex), delayMs),
      );
    },
    // 待っている台本をすぐに送り、すべて保存できたら true を返す
    async flush(): Promise<boolean> {
      await Promise.all([...new Set([...pending.keys(), ...inFlight.keys()])].map(send));
      return failed.size === 0;
    },
  };
}
