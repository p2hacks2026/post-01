const SAVE_DELAY_MS = 500;

type Draft = {
  script: string;
  timer?: ReturnType<typeof setTimeout>;
  queued: boolean;
  failed: boolean;
};

export class ScriptAutosave {
  private drafts = new Map<number, Draft>();
  private writing = Promise.resolve();

  constructor(
    private save: (slideNumber: number, script: string) => Promise<void>,
    private onFailureChange: (failed: boolean) => void,
  ) {}

  edit(slideNumber: number, script: string) {
    const previous = this.drafts.get(slideNumber);
    clearTimeout(previous?.timer);
    const draft: Draft = { script, queued: false, failed: previous?.failed ?? false };
    this.drafts.set(slideNumber, draft);
    draft.timer = setTimeout(() => this.enqueue(slideNumber, draft), SAVE_DELAY_MS);
  }

  // 開始前には入力直後の台本と前回失敗した台本も送って、保存完了を待つ。
  async flush() {
    for (const [slideNumber, draft] of this.drafts) this.enqueue(slideNumber, draft);
    await this.writing;
    return this.drafts.size === 0;
  }

  private enqueue(slideNumber: number, draft: Draft) {
    clearTimeout(draft.timer);
    if (draft.queued) return;
    draft.queued = true;
    // 先のリクエストが終わってから次を送る。遅れて届いた古い台本で上書きしない。
    this.writing = this.writing.then(async () => {
      if (this.drafts.get(slideNumber) !== draft) return;
      try {
        await this.save(slideNumber, draft.script);
        if (this.drafts.get(slideNumber) === draft) this.drafts.delete(slideNumber);
      } catch {
        draft.failed = true;
        draft.queued = false;
      }
      this.onFailureChange([...this.drafts.values()].some((entry) => entry.failed));
    });
  }
}
