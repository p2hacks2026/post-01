// 分は1桁から書き（0:12）、60分を超えても桁をそのまま増やす
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// 端末の時計がサーバーより遅れていて now が始めた時刻より前のときは、0:00 にする
export function elapsedTime(timerStartedAt: number | null, now: number): string | null {
  if (timerStartedAt === null) return null;
  return formatDuration(Math.max(0, now - timerStartedAt));
}
