import type { PresenterTimer } from "@shared/timer";

// GET を送ってから応答が届くまでに、timer_changed か、あとから送った GET の応答が届いていたら、
// その GET の応答は古いので使わない
export class TimerSync {
  private sent = 0;
  private applied = 0;

  constructor(
    private readonly fetchTimer: () => Promise<PresenterTimer>,
    private readonly onChange: (timer: PresenterTimer) => void,
  ) {}

  receive(timer: PresenterTimer) {
    this.applied = this.sent;
    this.onChange(timer);
  }

  // fetchTimer が失敗したときは、その例外を投げる
  async load() {
    const sequence = ++this.sent;
    const timer = await this.fetchTimer();
    if (sequence <= this.applied) return;
    this.applied = sequence;
    this.onChange(timer);
  }
}
